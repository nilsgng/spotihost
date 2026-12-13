from collections import defaultdict
from dataclasses import dataclass, field
from typing import Optional

from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.models import Album, AlbumGroup, Track, album_artists, track_album
from app.songs import ids_any, lock_tracks_exclusive, normalize_name


@dataclass
class _AlbumInfo:
    album_id: int
    group_id: int
    key: tuple
    total_tracks: int
    year: Optional[int] = None
    song_ids: set[int] = field(default_factory=set)


def new_album_group(db: Session) -> AlbumGroup:
    group = AlbumGroup()
    db.add(group)
    db.flush()
    return group


def album_group_subquery(spotify_id: str):
    return select(Album.group_id).where(Album.spotify_id == spotify_id).scalar_subquery()


def _load_infos(db: Session) -> list[_AlbumInfo]:
    artists = defaultdict(set)
    for album_id, artist_id in db.execute(
        select(album_artists.c.album_id, album_artists.c.artist_id)
    ):
        artists[album_id].add(artist_id)

    songs = defaultdict(set)
    for album_id, song_id in db.execute(
        select(track_album.c.album_id, Track.song_id).join(
            Track, Track.track_id == track_album.c.track_id
        )
    ):
        songs[album_id].add(song_id)

    rows = db.execute(
        select(
            Album.album_id,
            Album.group_id,
            Album.name,
            Album.album_type,
            Album.total_tracks,
            Album.release_date,
        ).where(Album.group_source == "auto")
    )
    return [
        _AlbumInfo(
            album_id=row.album_id,
            group_id=row.group_id,
            key=(
                normalize_name(row.name or ""),
                tuple(sorted(artists[row.album_id])),
                (row.album_type or "").lower(),
            ),
            total_tracks=row.total_tracks or 0,
            year=row.release_date.year if row.release_date else None,
            song_ids=songs[row.album_id],
        )
        for row in rows
    ]


def _same_release(a: _AlbumInfo, b: _AlbumInfo) -> bool:
    if a.song_ids & b.song_ids:
        return True
    if a.year is not None and b.year is not None and a.year != b.year:
        return False
    return a.total_tracks > 0 and a.total_tracks == b.total_tracks


def _cluster(infos: list[_AlbumInfo]) -> list[list[_AlbumInfo]]:
    by_key: dict[tuple, list[_AlbumInfo]] = defaultdict(list)
    clusters: list[list[_AlbumInfo]] = []

    for info in infos:
        name, artists, _ = info.key
        if name and artists:
            by_key[info.key].append(info)
        else:
            clusters.append([info])

    for group in by_key.values():
        parent = {info.album_id: info.album_id for info in group}

        def find(x: int) -> int:
            while parent[x] != x:
                parent[x] = parent[parent[x]]
                x = parent[x]
            return x

        for i, a in enumerate(group):
            for b in group[i + 1:]:
                if _same_release(a, b):
                    parent[find(b.album_id)] = find(a.album_id)

        merged: dict[int, list[_AlbumInfo]] = defaultdict(list)
        for info in group:
            merged[find(info.album_id)].append(info)
        clusters.extend(merged.values())

    clusters.sort(key=lambda c: min(i.album_id for i in c))
    return clusters


def _apply_clusters(db: Session, clusters: list[list[_AlbumInfo]]) -> None:
    current_ids = {i.group_id for c in clusters for i in c}
    blocked = {
        r[0]
        for r in db.execute(
            select(Album.group_id)
            .where(Album.group_id == ids_any(current_ids), Album.group_source != "auto")
            .distinct()
        )
    } if current_ids else set()

    claimed: set[int] = set()
    album_ids: list[int] = []
    group_ids: list[int] = []

    for cluster in clusters:
        candidates = sorted({i.group_id for i in cluster} - claimed - blocked)
        group_id = candidates[0] if candidates else new_album_group(db).group_id
        claimed.add(group_id)
        for info in cluster:
            if info.group_id != group_id:
                album_ids.append(info.album_id)
                group_ids.append(group_id)

    if album_ids:
        db.execute(
            text("""
                UPDATE albums a SET group_id = v.group_id
                FROM unnest(CAST(:album_ids AS integer[]), CAST(:group_ids AS integer[]))
                    AS v(album_id, group_id)
                WHERE a.album_id = v.album_id
            """),
            {"album_ids": album_ids, "group_ids": group_ids},
        )


def refresh_album_groups(db: Session) -> None:
    db.execute(text("""
        UPDATE album_groups g SET primary_album_id = sub.album_id
        FROM (
            SELECT DISTINCT ON (a.group_id) a.group_id, a.album_id
            FROM albums a
            ORDER BY a.group_id, a.release_date DESC NULLS LAST, a.total_tracks DESC, a.album_id DESC
        ) sub
        WHERE g.group_id = sub.group_id
          AND g.primary_album_id IS DISTINCT FROM sub.album_id
    """))
    db.execute(text("""
        DELETE FROM album_groups g
        WHERE NOT EXISTS (SELECT 1 FROM albums a WHERE a.group_id = g.group_id)
    """))


def albums_pending(db: Session) -> bool:
    return db.query(
        db.query(Album.album_id)
        .filter(Album.grouped == False, Album.group_source == "auto")
        .exists()
    ).scalar()


def regroup_albums(db: Session) -> None:
    lock_tracks_exclusive(db)
    _apply_clusters(db, _cluster(_load_infos(db)))
    db.query(Album).filter(Album.group_source == "auto", Album.grouped == False).update(
        {Album.grouped: True}, synchronize_session=False
    )
    db.flush()
    refresh_album_groups(db)
