from fastapi import APIRouter, Depends, Query
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas import SearchResponse, SearchResultItem

router = APIRouter(prefix="/search", tags=["search"])

MERGED_SQL = """
    SELECT * FROM (
        SELECT
            a.spotify_id, a.name, a.image_url_small,
            '' AS secondary_info, 'artist' AS type,
            similarity(a.name, :query) AS sim,
            COALESCE(lc.listen_count, 0) AS listen_count
        FROM artists a
        LEFT JOIN LATERAL (
            SELECT COUNT(l.listen_id) AS listen_count
            FROM listens l
            JOIN track_artists ta ON l.track_id = ta.track_id
            WHERE ta.artist_id = a.artist_id
              AND (l.skipped = false OR l.skipped IS NULL)
        ) lc ON true
        WHERE a.name ILIKE :prefix OR a.name % :query

        UNION ALL

        SELECT
            t.spotify_id, t.name, t.image_url_small,
            COALESCE(sa.secondary_info, ''), 'track' AS type,
            nm.sim AS sim,
            COALESCE(lc.listen_count, 0) AS listen_count
        FROM (
            SELECT m.song_id, MAX(similarity(m.name, :query)) AS sim
            FROM tracks m
            WHERE m.name ILIKE :prefix OR m.name % :query
            GROUP BY m.song_id
        ) nm
        JOIN songs s ON s.song_id = nm.song_id
        JOIN tracks t ON t.track_id = s.primary_track_id
        LEFT JOIN LATERAL (
            SELECT string_agg(ar.name, ', ') AS secondary_info
            FROM track_artists ta JOIN artists ar ON ta.artist_id = ar.artist_id
            WHERE ta.track_id = t.track_id
        ) sa ON true
        LEFT JOIN LATERAL (
            SELECT COUNT(l.listen_id) AS listen_count
            FROM listens l
            JOIN tracks st ON st.track_id = l.track_id
            WHERE st.song_id = s.song_id
              AND (l.skipped = false OR l.skipped IS NULL)
        ) lc ON true

        UNION ALL

        SELECT
            al.spotify_id, al.name, al.image_url_small,
            COALESCE(sa.secondary_info, ''), 'album' AS type,
            nm.sim AS sim,
            COALESCE(lc.listen_count, 0) AS listen_count
        FROM (
            SELECT m.group_id, MAX(similarity(m.name, :query)) AS sim
            FROM albums m
            WHERE m.name ILIKE :prefix OR m.name % :query
            GROUP BY m.group_id
        ) nm
        JOIN album_groups g ON g.group_id = nm.group_id
        JOIN albums al ON al.album_id = g.primary_album_id
        LEFT JOIN LATERAL (
            SELECT string_agg(ar.name, ', ') AS secondary_info
            FROM album_artists aa JOIN artists ar ON aa.artist_id = ar.artist_id
            WHERE aa.album_id = al.album_id
        ) sa ON true
        LEFT JOIN LATERAL (
            SELECT COUNT(DISTINCT l.listen_id) AS listen_count
            FROM listens l
            JOIN track_album tal ON l.track_id = tal.track_id
            JOIN albums ga ON ga.album_id = tal.album_id
            WHERE ga.group_id = nm.group_id
              AND (l.skipped = false OR l.skipped IS NULL)
        ) lc ON true
    ) combined
    ORDER BY (0.6 * sim + 0.4 * ln(listen_count + 1) / NULLIF(MAX(ln(listen_count + 1)) OVER (), 0)) DESC
    LIMIT 8
"""

MERGED_ILIKE_SQL = """
    SELECT * FROM (
        SELECT
            a.spotify_id, a.name, a.image_url_small,
            '' AS secondary_info, 'artist' AS type,
            0 AS sim,
            COALESCE(lc.listen_count, 0) AS listen_count
        FROM artists a
        LEFT JOIN LATERAL (
            SELECT COUNT(l.listen_id) AS listen_count
            FROM listens l
            JOIN track_artists ta ON l.track_id = ta.track_id
            WHERE ta.artist_id = a.artist_id
              AND (l.skipped = false OR l.skipped IS NULL)
        ) lc ON true
        WHERE a.name ILIKE :like

        UNION ALL

        SELECT
            t.spotify_id, t.name, t.image_url_small,
            COALESCE(sa.secondary_info, ''), 'track' AS type,
            0 AS sim,
            COALESCE(lc.listen_count, 0) AS listen_count
        FROM (
            SELECT m.song_id, 0 AS sim
            FROM tracks m
            WHERE m.name ILIKE :like
            GROUP BY m.song_id
        ) nm
        JOIN songs s ON s.song_id = nm.song_id
        JOIN tracks t ON t.track_id = s.primary_track_id
        LEFT JOIN LATERAL (
            SELECT string_agg(ar.name, ', ') AS secondary_info
            FROM track_artists ta JOIN artists ar ON ta.artist_id = ar.artist_id
            WHERE ta.track_id = t.track_id
        ) sa ON true
        LEFT JOIN LATERAL (
            SELECT COUNT(l.listen_id) AS listen_count
            FROM listens l
            JOIN tracks st ON st.track_id = l.track_id
            WHERE st.song_id = s.song_id
              AND (l.skipped = false OR l.skipped IS NULL)
        ) lc ON true

        UNION ALL

        SELECT
            al.spotify_id, al.name, al.image_url_small,
            COALESCE(sa.secondary_info, ''), 'album' AS type,
            0 AS sim,
            COALESCE(lc.listen_count, 0) AS listen_count
        FROM (
            SELECT m.group_id, 0 AS sim
            FROM albums m
            WHERE m.name ILIKE :like
            GROUP BY m.group_id
        ) nm
        JOIN album_groups g ON g.group_id = nm.group_id
        JOIN albums al ON al.album_id = g.primary_album_id
        LEFT JOIN LATERAL (
            SELECT string_agg(ar.name, ', ') AS secondary_info
            FROM album_artists aa JOIN artists ar ON aa.artist_id = ar.artist_id
            WHERE aa.album_id = al.album_id
        ) sa ON true
        LEFT JOIN LATERAL (
            SELECT COUNT(DISTINCT l.listen_id) AS listen_count
            FROM listens l
            JOIN track_album tal ON l.track_id = tal.track_id
            JOIN albums ga ON ga.album_id = tal.album_id
            WHERE ga.group_id = nm.group_id
              AND (l.skipped = false OR l.skipped IS NULL)
        ) lc ON true
    ) combined
    ORDER BY listen_count DESC
    LIMIT 8
"""


def _row_to_item(row) -> SearchResultItem:
    return SearchResultItem(
        spotify_id=row.spotify_id,
        name=row.name,
        image_url=row.image_url_small or "",
        type=row.type,
        secondary_info=row.secondary_info,
    )


@router.get("", response_model=SearchResponse)
def search(q: str = Query(..., min_length=2, max_length=100), db: Session = Depends(get_db)):
    query = q.strip()
    prefix = f"{query}%"
    like = f"%{query}%"

    try:
        rows = db.execute(text(MERGED_SQL), {"prefix": prefix, "query": query}).fetchall()
    except Exception:
        rows = db.execute(text(MERGED_ILIKE_SQL), {"like": like}).fetchall()

    items = [_row_to_item(r) for r in rows]
    return SearchResponse(
        tracks=[i for i in items if i.type == "track"],
        artists=[i for i in items if i.type == "artist"],
        albums=[i for i in items if i.type == "album"],
    )
