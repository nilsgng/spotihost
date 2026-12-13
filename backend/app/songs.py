import logging
import time
from collections import defaultdict
from dataclasses import dataclass
from threading import Lock
from typing import Iterable, Optional

import requests
from sqlalchemy import func, or_, select, text
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models import Song, Track, track_artists
from app.utils.spotify import get_valid_spotify_token

logger = logging.getLogger(__name__)

DURATION_TOLERANCE_S = 2
ISRC_BATCH_SIZE = 50
ISRC_BATCHES_PER_RUN = 20
FULL_REGROUP_THRESHOLD = 500

_maintenance_lock = Lock()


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


def _normalize_name(name: str) -> str:
    return " ".join(name.casefold().split())


def _durations_match(a: Optional[int], b: Optional[int]) -> bool:
    if a is None or b is None:
        return True
    return abs(a - b) <= DURATION_TOLERANCE_S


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
        query = query.where(Track.track_id.in_(ids))
        artist_query = artist_query.where(track_artists.c.track_id.in_(ids))

    artists = defaultdict(set)
    for track_id, artist_id in db.execute(artist_query):
        artists[track_id].add(artist_id)

    return [
        _TrackInfo(
            track_id=row.track_id,
            song_id=row.song_id,
            name_key=(_normalize_name(row.name), tuple(sorted(artists[row.track_id]))),
            duration=row.duration,
            isrc=row.isrc,
        )
        for row in db.execute(query)
    ]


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
            isrc_members_by_name[member.name_key].append((member, isrc))

    clusters: dict[str, list[_TrackInfo]] = {isrc: list(m) for isrc, m in by_isrc.items()}
    loose: list[_TrackInfo] = []

    for info in without_isrc:
        matches = {
            isrc
            for member, isrc in isrc_members_by_name.get(info.name_key, [])
            if _durations_match(info.duration, member.duration)
        }
        if len(matches) == 1:
            clusters[matches.pop()].append(info)
        else:
            loose.append(info)

    parent = {info.track_id: info.track_id for info in loose}

    def find(x: int) -> int:
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    loose_by_name: dict[tuple, list[_TrackInfo]] = defaultdict(list)
    for info in loose:
        loose_by_name[info.name_key].append(info)

    for group in loose_by_name.values():
        group.sort(key=lambda i: (i.duration is None, i.duration or 0))
        for i, a in enumerate(group):
            for b in group[i + 1:]:
                if _durations_match(a.duration, b.duration):
                    parent[find(b.track_id)] = find(a.track_id)

    loose_clusters: dict[int, list[_TrackInfo]] = defaultdict(list)
    for info in loose:
        loose_clusters[find(info.track_id)].append(info)

    result = list(clusters.values()) + list(loose_clusters.values())
    result.sort(key=lambda c: min(i.track_id for i in c))
    return result


def _manual_song_ids(db: Session, song_ids: set[int]) -> set[int]:
    if not song_ids:
        return set()
    rows = db.execute(
        select(Track.song_id)
        .where(Track.song_id.in_(song_ids), Track.song_source != "auto")
        .distinct()
    )
    return {r[0] for r in rows}


def _apply_clusters(db: Session, clusters: list[list[_TrackInfo]]) -> set[int]:
    current_ids = {i.song_id for c in clusters for i in c}
    blocked = _manual_song_ids(db, current_ids)
    claimed: set[int] = set()
    touched: set[int] = set(current_ids)

    for cluster in clusters:
        candidates = sorted({i.song_id for i in cluster} - claimed - blocked)
        song_id = candidates[0] if candidates else new_song(db).song_id
        claimed.add(song_id)
        touched.add(song_id)

        moved = [i.track_id for i in cluster if i.song_id != song_id]
        if moved:
            db.query(Track).filter(Track.track_id.in_(moved)).update(
                {Track.song_id: song_id}, synchronize_session=False
            )

    ids = [i.track_id for c in clusters for i in c]
    if ids:
        db.query(Track).filter(Track.track_id.in_(ids)).update(
            {Track.grouped: True}, synchronize_session=False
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
                ORDER BY t.song_id, a.release_date DESC NULLS LAST, t.track_id DESC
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
    seeds = db.query(Track.track_id, Track.name, Track.isrc).filter(
        Track.track_id.in_(track_ids)
    ).all()

    names = {_normalize_name(s.name) for s in seeds}
    isrcs = {s.isrc for s in seeds if s.isrc}

    conditions = [func.lower(func.trim(Track.name)).in_(names)]
    if isrcs:
        conditions.append(Track.isrc.in_(isrcs))

    block = {
        row.track_id
        for row in db.query(Track.track_id, Track.name, Track.isrc).filter(or_(*conditions))
        if _normalize_name(row.name) in names or row.isrc in isrcs
    }
    block.update(track_ids)

    song_ids = {r[0] for r in db.query(Track.song_id).filter(Track.track_id.in_(block))}
    block.update(r[0] for r in db.query(Track.track_id).filter(Track.song_id.in_(song_ids)))
    return block


def regroup_all(db: Session) -> None:
    clusters = _cluster(_load_infos(db))
    _apply_clusters(db, clusters)
    db.flush()
    refresh_songs(db)


def regroup_tracks(db: Session, track_ids: list[int]) -> None:
    if not track_ids:
        return
    block = _block_for(db, track_ids)
    clusters = _cluster(_load_infos(db, block))
    touched = _apply_clusters(db, clusters)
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
            db.query(Track)
            .filter(Track.isrc_checked == False)
            .order_by(Track.track_id)
            .limit(ISRC_BATCH_SIZE)
            .all()
        )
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

        for track in batch:
            isrc = found.get(track.spotify_id)
            if isrc and track.isrc != isrc:
                track.isrc = isrc
                track.grouped = False
            track.isrc_checked = True

        db.commit()
        checked += len(batch)
        time.sleep(0.5)

    return checked


def run_song_maintenance() -> None:
    if not _maintenance_lock.acquire(blocking=False):
        return

    db = SessionLocal()
    try:
        checked = backfill_isrc(db)
        if checked:
            logger.info(f"Checked ISRC for {checked} tracks")

        pending = [
            r[0]
            for r in db.query(Track.track_id)
            .filter(Track.grouped == False, Track.song_source == "auto")
            .all()
        ]
        if not pending:
            return

        if len(pending) > FULL_REGROUP_THRESHOLD:
            regroup_all(db)
        else:
            regroup_tracks(db, pending)
        db.commit()
        logger.info(f"Grouped {len(pending)} tracks into songs")
    except Exception as e:
        db.rollback()
        logger.error(f"Song maintenance failed: {e}")
    finally:
        db.close()
        _maintenance_lock.release()
