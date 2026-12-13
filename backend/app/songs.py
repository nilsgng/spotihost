import logging
import re
import time
from collections import defaultdict
from dataclasses import dataclass
from threading import Lock
from typing import Iterable, Optional

import requests
from sqlalchemy import Integer, String, any_, func, literal, or_, select, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models import Song, Track, track_artists
from app.utils.spotify import get_valid_spotify_token

logger = logging.getLogger(__name__)

DURATION_TOLERANCE_S = 2
ISRC_BATCH_SIZE = 50
ISRC_BATCHES_PER_RUN = 20
FULL_REGROUP_THRESHOLD = 5000
FULL_REGROUP_INTERVAL_S = 30 * 60
TRACKS_LOCK_KEY = 7310482215

_maintenance_lock = Lock()
_last_full_regroup = 0.0


@dataclass
class _TrackInfo:
    track_id: int
    song_id: int
    name_key: tuple
    duration: Optional[int]
    isrc: Optional[str]


def normalize_isrc(value: Optional[str]) -> Optional[str]:
    if not value:
        return None
    cleaned = value.replace("-", "").strip().upper()
    return cleaned or None


_SPACE_CLASS = r"[\s\u00a0\u1680\u2000-\u200b\u2028\u2029\u202f\u205f\u3000\ufeff]+"
_SPACE_RE = re.compile(_SPACE_CLASS)


def normalize_name(name: str) -> str:
    return _SPACE_RE.sub(" ", name.lower()).strip()


def _sql_normalized_name():
    return func.btrim(func.regexp_replace(func.lower(Track.name), _SPACE_CLASS, " ", "g"))


def ids_any(values: Iterable[int]):
    return any_(literal(list(values), ARRAY(Integer)))


def _strings(values: Iterable[str]):
    return any_(literal(list(values), ARRAY(String)))


def _durations_match(a: Optional[int], b: Optional[int]) -> bool:
    if a is None or b is None:
        return False
    return abs(a - b) <= DURATION_TOLERANCE_S


def lock_tracks_shared(db: Session) -> None:
    db.execute(text("SELECT pg_advisory_xact_lock_shared(:key)"), {"key": TRACKS_LOCK_KEY})


def lock_tracks_exclusive(db: Session) -> None:
    db.execute(text("SELECT pg_advisory_xact_lock(:key)"), {"key": TRACKS_LOCK_KEY})


def song_id_subquery(spotify_id: str):
    return select(Track.song_id).where(Track.spotify_id == spotify_id).scalar_subquery()


def new_song(db: Session) -> Song:
    song = Song()
    db.add(song)
    db.flush()
    return song


def _load_infos(db: Session, track_ids: Optional[Iterable[int]] = None) -> list[_TrackInfo]:
    query = select(
        Track.track_id, Track.song_id, Track.name, Track.duration, Track.isrc
    ).where(Track.song_source == "auto")
    artist_query = select(track_artists.c.track_id, track_artists.c.artist_id)

    if track_ids is not None:
        ids = list(track_ids)
        if not ids:
            return []
        query = query.where(Track.track_id == ids_any(ids))
        artist_query = artist_query.where(track_artists.c.track_id == ids_any(ids))

    artists = defaultdict(set)
    for track_id, artist_id in db.execute(artist_query):
        artists[track_id].add(artist_id)

    return [
        _TrackInfo(
            track_id=row.track_id,
            song_id=row.song_id,
            name_key=(normalize_name(row.name), tuple(sorted(artists[row.track_id]))),
            duration=row.duration,
            isrc=row.isrc,
        )
        for row in db.execute(query)
    ]


def _name_matchable(info: _TrackInfo) -> bool:
    return bool(info.name_key[0]) and bool(info.name_key[1]) and info.duration is not None


def _cluster(infos: list[_TrackInfo]) -> list[list[_TrackInfo]]:
    by_isrc: dict[str, list[_TrackInfo]] = defaultdict(list)
    without_isrc: list[_TrackInfo] = []
    for info in infos:
        if info.isrc:
            by_isrc[info.isrc].append(info)
        else:
            without_isrc.append(info)

    isrc_members_by_name: dict[tuple, list[tuple[_TrackInfo, str]]] = defaultdict(list)
    for isrc, members in by_isrc.items():
        for member in members:
            if _name_matchable(member):
                isrc_members_by_name[member.name_key].append((member, isrc))

    clusters: list[list[_TrackInfo]] = [list(m) for m in by_isrc.values()]
    cluster_by_isrc = {isrc: clusters[i] for i, isrc in enumerate(by_isrc)}
    loose: list[_TrackInfo] = []

    for info in without_isrc:
        if not _name_matchable(info):
            clusters.append([info])
            continue
        matches = {
            isrc
            for member, isrc in isrc_members_by_name.get(info.name_key, [])
            if _durations_match(info.duration, member.duration)
        }
        if len(matches) == 1:
            cluster_by_isrc[matches.pop()].append(info)
        else:
            loose.append(info)

    loose_by_name: dict[tuple, list[_TrackInfo]] = defaultdict(list)
    for info in loose:
        loose_by_name[info.name_key].append(info)

    for group in loose_by_name.values():
        group.sort(key=lambda i: (i.duration, i.track_id))
        current: list[_TrackInfo] = []
        for info in group:
            if current and info.duration - current[0].duration > DURATION_TOLERANCE_S:
                clusters.append(current)
                current = []
            current.append(info)
        if current:
            clusters.append(current)

    clusters.sort(key=lambda c: min(i.track_id for i in c))
    return clusters


def _manual_song_ids(db: Session, song_ids: set[int]) -> set[int]:
    if not song_ids:
        return set()
    rows = db.execute(
        select(Track.song_id)
        .where(Track.song_id == ids_any(song_ids), Track.song_source != "auto")
        .distinct()
    )
    return {r[0] for r in rows}


def _apply_clusters(db: Session, clusters: list[list[_TrackInfo]]) -> set[int]:
    current_ids = {i.song_id for c in clusters for i in c}
    blocked = _manual_song_ids(db, current_ids)
    claimed: set[int] = set()
    touched: set[int] = set(current_ids)
    moves: dict[int, list[int]] = defaultdict(list)

    for cluster in clusters:
        candidates = sorted({i.song_id for i in cluster} - claimed - blocked)
        song_id = candidates[0] if candidates else new_song(db).song_id
        claimed.add(song_id)
        touched.add(song_id)
        for info in cluster:
            if info.song_id != song_id:
                moves[song_id].append(info.track_id)

    if moves:
        db.execute(
            text("""
                UPDATE tracks t SET song_id = v.song_id
                FROM unnest(CAST(:track_ids AS integer[]), CAST(:song_ids AS integer[]))
                    AS v(track_id, song_id)
                WHERE t.track_id = v.track_id
            """),
            {
                "track_ids": [tid for tids in moves.values() for tid in tids],
                "song_ids": [sid for sid, tids in moves.items() for _ in tids],
            },
        )

    return touched


def refresh_songs(db: Session, song_ids: Optional[set[int]] = None) -> None:
    where = "" if song_ids is None else "WHERE t.song_id = ANY(:ids)"
    params = {} if song_ids is None else {"ids": list(song_ids)}

    db.execute(
        text(f"""
            UPDATE songs s SET primary_track_id = sub.track_id
            FROM (
                SELECT DISTINCT ON (t.song_id) t.song_id, t.track_id
                FROM tracks t
                LEFT JOIN track_album ta ON ta.track_id = t.track_id
                LEFT JOIN albums a ON a.album_id = ta.album_id
                {where}
                ORDER BY t.song_id,
                    CASE WHEN a.album_type = 'compilation' THEN 1 ELSE 0 END,
                    a.release_date DESC NULLS LAST,
                    t.track_id DESC
            ) sub
            WHERE s.song_id = sub.song_id
              AND s.primary_track_id IS DISTINCT FROM sub.track_id
        """),
        params,
    )

    orphan_filter = "" if song_ids is None else "AND s.song_id = ANY(:ids)"
    db.execute(
        text(f"""
            DELETE FROM songs s
            WHERE NOT EXISTS (SELECT 1 FROM tracks t WHERE t.song_id = s.song_id)
            {orphan_filter}
        """),
        params,
    )


def _block_for(db: Session, track_ids: list[int]) -> set[int]:
    seeds = db.query(Track.name, Track.isrc).filter(Track.track_id == ids_any(track_ids)).all()

    names = {normalize_name(s.name) for s in seeds}
    isrcs = {s.isrc for s in seeds if s.isrc}

    conditions = [_sql_normalized_name() == _strings(names)]
    if isrcs:
        conditions.append(Track.isrc == _strings(isrcs))

    block = {
        row.track_id
        for row in db.query(Track.track_id, Track.name, Track.isrc).filter(or_(*conditions))
        if normalize_name(row.name) in names or row.isrc in isrcs
    }
    block.update(track_ids)

    song_ids = {
        r[0] for r in db.query(Track.song_id).filter(Track.track_id == ids_any(block)).distinct()
    }
    block.update(r[0] for r in db.query(Track.track_id).filter(Track.song_id == ids_any(song_ids)))
    return block


def regroup_all(db: Session) -> None:
    lock_tracks_exclusive(db)
    clusters = _cluster(_load_infos(db))
    _apply_clusters(db, clusters)
    db.query(Track).filter(Track.song_source == "auto", Track.grouped == False).update(
        {Track.grouped: True}, synchronize_session=False
    )
    db.flush()
    refresh_songs(db)


def regroup_tracks(db: Session, track_ids: list[int]) -> None:
    if not track_ids:
        return
    lock_tracks_exclusive(db)
    block = _block_for(db, track_ids)
    clusters = _cluster(_load_infos(db, block))
    touched = _apply_clusters(db, clusters)
    db.query(Track).filter(Track.track_id == ids_any(block), Track.grouped == False).update(
        {Track.grouped: True}, synchronize_session=False
    )
    db.flush()
    refresh_songs(db, touched)


def backfill_isrc(db: Session) -> int:
    try:
        token = get_valid_spotify_token(db)
    except Exception:
        return 0

    checked = 0
    headers = {"Authorization": f"Bearer {token}"}

    for _ in range(ISRC_BATCHES_PER_RUN):
        batch = (
            db.query(Track.track_id, Track.spotify_id)
            .filter(Track.isrc_checked == False)
            .order_by(Track.track_id)
            .limit(ISRC_BATCH_SIZE)
            .all()
        )
        db.rollback()
        if not batch:
            break

        try:
            response = requests.get(
                "https://api.spotify.com/v1/tracks",
                params={"ids": ",".join(t.spotify_id for t in batch)},
                headers=headers,
                timeout=30,
            )
        except requests.RequestException as e:
            logger.warning(f"ISRC backfill request failed: {e}")
            break

        if response.status_code == 429:
            logger.info("ISRC backfill rate limited, continuing later")
            break
        if response.status_code != 200:
            logger.warning(f"ISRC backfill got status {response.status_code}, continuing later")
            break

        found = {
            t["id"]: normalize_isrc((t.get("external_ids") or {}).get("isrc"))
            for t in response.json().get("tracks", [])
            if t and t.get("id")
        }

        lock_tracks_exclusive(db)
        for track in db.query(Track).filter(
            Track.track_id == ids_any(t.track_id for t in batch), Track.isrc_checked == False
        ):
            isrc = found.get(track.spotify_id)
            if isrc and track.isrc != isrc:
                track.isrc = isrc
                track.grouped = False
            track.isrc_checked = True
        db.commit()

        checked += len(batch)
        time.sleep(0.5)

    return checked


def _regroup_pending_tracks(db: Session) -> int:
    global _last_full_regroup

    pending = [
        r[0]
        for r in db.query(Track.track_id)
        .filter(Track.grouped == False, Track.song_source == "auto")
        .all()
    ]
    if not pending:
        return 0

    if len(pending) > FULL_REGROUP_THRESHOLD:
        if _last_full_regroup and time.monotonic() - _last_full_regroup < FULL_REGROUP_INTERVAL_S:
            return 0
        regroup_all(db)
        _last_full_regroup = time.monotonic()
    else:
        regroup_tracks(db, pending)
    return len(pending)


def run_song_maintenance() -> None:
    from app.album_groups import albums_pending, regroup_albums

    if not _maintenance_lock.acquire(blocking=False):
        return

    db = SessionLocal()
    try:
        checked = backfill_isrc(db)
        if checked:
            logger.info(f"Checked ISRC for {checked} tracks")

        grouped = _regroup_pending_tracks(db)
        if grouped:
            db.commit()
            logger.info(f"Grouped {grouped} tracks into songs")

        if grouped or albums_pending(db):
            regroup_albums(db)
            db.commit()
            logger.info("Grouped album editions")
    except Exception as e:
        db.rollback()
        logger.error(f"Song maintenance failed: {e}")
    finally:
        db.close()
        _maintenance_lock.release()
