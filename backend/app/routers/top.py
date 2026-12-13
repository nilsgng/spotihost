from typing import List
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func, distinct, or_
from app.database import get_db
from datetime import datetime
from app.models import (
    Album, 
    Listen, 
    Artist, 
    Track, 
    Song, 
    AlbumGroup, 
    track_artists, 
    track_album, 
)
from app.utils.spotify import enrich_artist_images
from app.schemas import ArtistLink, SimpleAlbum, SimpleArtist, SimpleTrack 

router = APIRouter(prefix="/top", tags=["top"])

PLACEHOLDER_IMAGE_URL = "https://dummyimage.com/100/fff/0011ff.png&text=Image+Not+Found"



@router.get("/top-artists", response_model=List[SimpleArtist])
def get_top_artists(
    start: str = Query(...),
    end: str = Query(...),
    limit: int = Query(10),
    db: Session = Depends(get_db)
):
    """Get the top artists within a time range."""
    try:
        start_datetime = datetime.fromisoformat(start)
        end_datetime = datetime.fromisoformat(end)

        top_artists_data = (
            db.query(
                Artist, 
                func.count(Listen.listen_id).label("listen_count")
            )
            .join(track_artists, Artist.artist_id == track_artists.c.artist_id)
            .join(Track, Track.track_id == track_artists.c.track_id)
            .join(Listen, Listen.track_id == Track.track_id)
            .filter(Listen.played_at.between(start_datetime, end_datetime))
            .filter((Listen.skipped == False) | (Listen.skipped == None))
            .group_by(Artist)
            .order_by(func.count(Listen.listen_id).desc())
            .limit(limit)
            .all()
        )
    
        result = []
        for artist, listen_count in top_artists_data:
            enrich_artist_images(artist, db)

            result.append(
                SimpleArtist(
                    spotify_id=artist.spotify_id,
                    name=artist.name,
                    image_url=artist.image_url_small or PLACEHOLDER_IMAGE_URL,
                    listen_count=listen_count
                )
            )

        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/top-tracks", response_model=List[SimpleTrack])
def get_top_tracks(
    start: str = Query(...),
    end: str = Query(...),
    limit: int = 10,
    db: Session = Depends(get_db)
):
    """Get the top tracks within a time range."""
    try:
        start_datetime = datetime.fromisoformat(start)
        end_datetime = datetime.fromisoformat(end)

        top_songs = (
            db.query(Track.song_id, func.count(Listen.listen_id).label("listen_count"))
            .join(Listen, Listen.track_id == Track.track_id)
            .filter(Listen.played_at.between(start_datetime, end_datetime))
            .filter((Listen.skipped == False) | (Listen.skipped == None))
            .group_by(Track.song_id)
            .order_by(func.count(Listen.listen_id).desc(), Track.song_id)
            .limit(limit)
            .all()
        )
        primaries = {
            song.song_id: song.primary_track
            for song in db.query(Song)
            .options(joinedload(Song.primary_track).joinedload(Track.artists))
            .filter(Song.song_id.in_([s for s, _ in top_songs]))
        }
        top_tracks_data = [
            (primaries[song_id], count)
            for song_id, count in top_songs
            if primaries.get(song_id)
        ]

        result = []
        for track, listen_count in top_tracks_data:
            
            artist_links = [
                ArtistLink(
                    name=artist.name, 
                    url=f"/artist/{artist.spotify_id}"
                ) 
                for artist in track.artists
            ]

            result.append(
                SimpleTrack(
                    spotify_id=track.spotify_id,
                    name=track.name,
                    cover_url=track.image_url_small or PLACEHOLDER_IMAGE_URL,
                    listen_count=listen_count,
                    artists=artist_links
                )
            )

        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/top-albums", response_model=List[SimpleAlbum])
def get_top_albums(
    start: str = Query(...),
    end: str = Query(...),
    limit: int = Query(10),
    db: Session = Depends(get_db)
):
    """Get the top albums within a time range."""
    try:
        start_datetime = datetime.fromisoformat(start)
        end_datetime = datetime.fromisoformat(end)

        top_groups = (
            db.query(
                Album.group_id,
                func.count(distinct(Listen.listen_id)).label("listen_count")
            )
            .join(track_album, Album.album_id == track_album.c.album_id)
            .join(Listen, Listen.track_id == track_album.c.track_id)
            .filter(Listen.played_at.between(start_datetime, end_datetime))
            .filter((Listen.skipped == False) | (Listen.skipped == None))
            .group_by(Album.group_id)
            .order_by(func.count(distinct(Listen.listen_id)).desc(), Album.group_id)
            .limit(limit)
            .all()
        )
        primaries = {
            group.group_id: group.primary_album
            for group in db.query(AlbumGroup)
            .options(joinedload(AlbumGroup.primary_album).joinedload(Album.artists))
            .filter(AlbumGroup.group_id.in_([g for g, _ in top_groups]))
        }
        top_albums = [
            (primaries[group_id], count)
            for group_id, count in top_groups
            if primaries.get(group_id)
        ]

        result = []
        for album, listen_count in top_albums:
            artists_info = [
                ArtistLink(
                    name=artist.name, 
                    url=f"/artist/{artist.spotify_id}"
                )
                for artist in album.artists
            ]

            result.append(
                SimpleAlbum(
                    spotify_id=album.spotify_id,
                    name=album.name,
                    cover_url=album.image_url_small or PLACEHOLDER_IMAGE_URL,
                    listen_count=listen_count,
                    artists=artists_info,
                    album_type=album.album_type or "Unknown"
                )
            )

        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))