from fastapi import APIRouter, HTTPException, Depends
import requests
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload
from app.models import Album, Listen, Track, track_album, track_artists
from app.schemas import AdvancedAlbum, AlbumCreate, AlbumOut, AlbumVersion, ArtistLink, SimpleArtist, SimpleTrack
from app.database import get_db
from app.utils.spotify import enrich_artist_images, get_valid_spotify_token
from app.ingestion import create_or_get_artist, create_or_get_album, parse_date, get_image_qualities
from app.songs import lock_tracks_shared, normalize_name
from app.album_groups import new_album_group

router = APIRouter(prefix="/album", tags=["album"])

@router.post("/", response_model=AlbumOut)
def create_album(album: AlbumCreate, db: Session = Depends(get_db)):
    lock_tracks_shared(db)
    db_album = Album(**album.model_dump(), group_id=new_album_group(db).group_id)
    db.add(db_album)
    db.flush()
    db_album.group.primary_album_id = db_album.album_id
    db.commit()
    db.refresh(db_album)
    return db_album


@router.get("/{spotify_id}", response_model=AdvancedAlbum)
def get_album_details(spotify_id: str, db: Session = Depends(get_db)):
    album = (
        db.query(Album)
        .options(
            joinedload(Album.artists),
            joinedload(Album.tracks).joinedload(Track.artists)
        )
        .filter(Album.spotify_id == spotify_id)
        .first()
    )

    # If album not found, try to fetch from Spotify API
    if not album:
        try:
            token = get_valid_spotify_token(db)
            if not token:
                raise HTTPException(status_code=404, detail="Album not found and unable to fetch from Spotify")
            
            album = fetch_and_ingest_album(spotify_id, db, token)
            
            album = (
                db.query(Album)
                .options(
                    joinedload(Album.artists),
                    joinedload(Album.tracks).joinedload(Track.artists)
                )
                .filter(Album.spotify_id == spotify_id)
                .first()
            )
            
            if not album:
                raise HTTPException(status_code=404, detail="Album not found after ingestion")
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=404, detail=f"Album not found: {str(e)}")

    group_albums = (
        db.query(Album)
        .options(
            joinedload(Album.artists),
            joinedload(Album.tracks).joinedload(Track.artists),
        )
        .filter(Album.group_id == album.group_id)
        .all()
    )
    primary = next(
        (a for a in group_albums if a.album_id == album.group.primary_album_id), album
    )
    group_album_ids = [a.album_id for a in group_albums]
    group_tracks = {t.track_id: t for a in group_albums for t in a.tracks}

    not_skipped = (Listen.skipped == False) | (Listen.skipped == None)

    album_listen_count: int = (
        db.query(func.count(func.distinct(Listen.listen_id)))
        .join(track_album, track_album.c.track_id == Listen.track_id)
        .filter(track_album.c.album_id.in_(group_album_ids))
        .filter(not_skipped)
        .scalar()
        or 0
    )

    edition_counts = dict(
        db.query(track_album.c.album_id, func.count(Listen.listen_id))
        .join(Listen, Listen.track_id == track_album.c.track_id)
        .filter(track_album.c.album_id.in_(group_album_ids))
        .filter(not_skipped)
        .group_by(track_album.c.album_id)
        .all()
    )

    song_count_map = dict(
        db.query(Track.song_id, func.count(Listen.listen_id))
        .join(Listen, Listen.track_id == Track.track_id)
        .filter(Track.song_id.in_({t.song_id for t in group_tracks.values()}))
        .filter(not_skipped)
        .group_by(Track.song_id)
        .all()
    )
    db_tracks_map = {t.spotify_id: t for t in group_tracks.values()}
    name_count_map = {
        normalize_name(t.name): song_count_map.get(t.song_id, 0)
        for t in group_tracks.values()
    }

    artist_ids = [a.artist_id for a in primary.artists]
    artist_listen_count_map = dict(
        db.query(track_artists.c.artist_id, func.count(Listen.listen_id))
        .join(Listen, Listen.track_id == track_artists.c.track_id)
        .filter(track_artists.c.artist_id.in_(artist_ids))
        .filter(not_skipped)
        .group_by(track_artists.c.artist_id)
        .all()
    )

    artists: list[SimpleArtist] = []
    for a in primary.artists:
        enrich_artist_images(a, db)
        artists.append(
            SimpleArtist(
                spotify_id=a.spotify_id,
                name=a.name,
                image_url=a.image_url_small or "",
                listen_count=artist_listen_count_map.get(a.artist_id, 0),
            )
        )

    popularity = 0
    final_tracks: list[SimpleTrack] = []

    try:
        token = get_valid_spotify_token(db)
        if token:
            response = requests.get(
                f"https://api.spotify.com/v1/albums/{primary.spotify_id}",
                headers={"Authorization": f"Bearer {token}"},
                timeout=5,
            )

            if response.status_code == 200:
                data = response.json()
                popularity = data.get("popularity", 0)

                for item in data.get("tracks", {}).get("items", []):
                    sp_id = item.get("id")
                    if not sp_id:
                        continue

                    db_track = db_tracks_map.get(sp_id)
                    if db_track:
                        count = song_count_map.get(db_track.song_id, 0)
                    else:
                        count = name_count_map.get(normalize_name(item.get("name", "")), 0)

                    final_tracks.append(
                        SimpleTrack(
                            spotify_id=sp_id,
                            name=item["name"],
                            cover_url=primary.image_url_small or "",
                            listen_count=count,
                            artists=[
                                ArtistLink(name=a["name"], url=f"/artist/{a['id']}")
                                for a in item.get("artists", [])
                            ],
                        )
                    )

    except Exception:
        pass

    if not final_tracks:
        seen_songs: set[int] = set()
        for db_track in sorted(group_tracks.values(), key=lambda t: t.track_id):
            if db_track.song_id in seen_songs:
                continue
            seen_songs.add(db_track.song_id)
            final_tracks.append(
                SimpleTrack(
                    spotify_id=db_track.spotify_id,
                    name=db_track.name,
                    cover_url=db_track.image_url_small or primary.image_url_small or "",
                    listen_count=song_count_map.get(db_track.song_id, 0),
                    artists=[
                        ArtistLink(name=a.name, url=f"/artist/{a.spotify_id}")
                        for a in db_track.artists
                    ],
                )
            )

    versions = sorted(
        (
            AlbumVersion(
                spotify_id=a.spotify_id,
                name=a.name,
                album_type=a.album_type,
                release_date=a.release_date.isoformat() if a.release_date else None,
                total_tracks=a.total_tracks or 0,
                cover_url=a.image_url_small or "",
                listen_count=edition_counts.get(a.album_id, 0),
            )
            for a in group_albums
        ),
        key=lambda v: v.release_date or "",
        reverse=True,
    )

    return AdvancedAlbum(
        name=primary.name,
        artists=artists,
        release_date=primary.release_date.isoformat() if primary.release_date else "",  # type: ignore
        total_tracks=len(final_tracks),
        image_url=primary.image_url_medium or "",
        popularity=popularity,
        listen_count=album_listen_count,
        tracks=final_tracks,
        album_type=primary.album_type or "",
        versions=versions,
    )


def fetch_and_ingest_album(spotify_id: str, db: Session, token: str):
    """Fetch album from Spotify API and ingest it into database."""
    url = f"https://api.spotify.com/v1/albums/{spotify_id}"
    headers = {"Authorization": f"Bearer {token}"}
    
    response = requests.get(url, headers=headers, timeout=5)
    
    if response.status_code != 200:
        raise HTTPException(status_code=404, detail="Album not found on Spotify")
    
    data = response.json()
    
    # Process album artists
    album_artist_ids = []
    for a in data.get("artists", []):
        artist_data = requests.get(
            f"https://api.spotify.com/v1/artists/{a['id']}", 
            headers=headers, 
            timeout=5
        ).json()
        
        a_imgs = artist_data.get("images", [])
        a_sma, a_med, a_lrg = get_image_qualities(a_imgs)
        
        artist, _ = create_or_get_artist(
            db=db,
            spotify_id=a["id"],
            name=a["name"],
            image_url_small=a_sma,
            image_url_medium=a_med,
            image_url_large=a_lrg,
        )
        album_artist_ids.append(a["id"])
    
    # Process album
    al_imgs = data.get("images", [])
    al_sma, al_med, al_lrg = get_image_qualities(al_imgs)
    rel_date = parse_date(data.get("release_date"), data.get("release_date_precision"))
    
    album, _ = create_or_get_album(
        db=db,
        spotify_id=spotify_id,
        name=data.get("name"),
        artist_ids=album_artist_ids,
        release_date=rel_date,
        release_date_precision=data.get("release_date_precision"),
        album_type=data.get("album_type"),
        total_tracks=data.get("total_tracks", 0),
        image_url_small=al_sma,
        image_url_medium=al_med,
        image_url_large=al_lrg,
    )
    
    db.commit()
    return album