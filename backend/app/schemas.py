from pydantic import BaseModel, ConfigDict, field_serializer
from typing import Optional, List
from datetime import date, datetime, timezone

class ArtistBase(BaseModel):
    spotify_id: str
    name: str
    image_url: Optional[str] = None

class ArtistCreate(ArtistBase):
    pass

class ArtistOut(ArtistBase):
    artist_id: int

    model_config = ConfigDict(from_attributes=True)

class AlbumBase(BaseModel):
    spotify_id: str
    name: str
    release_date: Optional[date] = None
    release_date_precision: Optional[str] = None
    album_type: Optional[str] = None
    total_tracks: int = 0
    image_url_small: Optional[str] = None
    image_url_medium: Optional[str] = None
    image_url_large: Optional[str] = None

class AlbumCreate(AlbumBase):
    pass

class AlbumOut(AlbumBase):
    album_id: int

    model_config = ConfigDict(from_attributes=True)

class TrackBase(BaseModel):
    spotify_id: str
    name: str
    duration: Optional[int] = None
    image_url_small: Optional[str] = None
    image_url_medium: Optional[str] = None
    image_url_large: Optional[str] = None

class TrackCreate(TrackBase):
    artist_ids: Optional[List[int]] = []
    album_ids: Optional[List[int]] = []

class TrackOut(TrackBase):
    track_id: int

    model_config = ConfigDict(from_attributes=True)

class ListenCreate(BaseModel):
    track_id: int
    played_at: datetime
    context_type: Optional[str] = None

class ListenOut(BaseModel):
    listen_id: int
    track_id: int
    played_at: datetime

    @field_serializer("played_at")
    def serialize_played_at(self, v: datetime) -> str:
        return v.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")

class RecentListenItem(BaseModel):
    listen_id: int
    track_id: int
    played_at: datetime
    context_type: Optional[str] = None
    track_name: str
    track_duration: int
    cover_url: Optional[str] = None
    artist_names: str

class TopArtist(BaseModel):
    artist_id: int
    name: str
    image_url: str
    listen_count: int

class TopTrack(BaseModel):
    track_id: int
    name: str
    cover_url: str
    listen_count: int
    artist_name: str

class TopAlbum(BaseModel):
    album_id: int
    name: str
    cover_url: str
    listen_count: int
    artist_name: str



class ArtistLink(BaseModel):
    name: str
    url: str



class SimpleTrack(BaseModel):
    spotify_id: str
    name: str
    cover_url: str
    listen_count: int
    artists: List[ArtistLink]

class SimpleAlbum(BaseModel):
    spotify_id: str
    name: str
    cover_url: str
    listen_count: int
    artists: List[ArtistLink]
    album_type: str

class SimpleArtist(BaseModel):
    spotify_id: str
    name: str
    image_url: str
    listen_count: int

class SimpleListen(BaseModel):
    listen_id: int
    track_id: int
    track_spotify_id: str
    played_at: str
    track_name: str
    cover_url: Optional[str] = None
    artists: List[ArtistLink]

class SimpleListenResponse(BaseModel):
    listens: List[SimpleListen]




class TrackVersion(BaseModel):
    spotify_id: str
    name: str
    album_spotify_id: Optional[str] = None
    album_name: Optional[str] = None
    album_type: Optional[str] = None
    release_date: Optional[str] = None
    cover_url: str
    listen_count: int

class AdvancedTrack(BaseModel):
    name: str
    artists: List[SimpleArtist]
    album: SimpleAlbum
    image_url: str
    duration_s: float
    popularity: int
    listen_count: int
    explicit: bool
    versions: List[TrackVersion] = []

class AlbumVersion(BaseModel):
    spotify_id: str
    name: str
    album_type: Optional[str] = None
    release_date: Optional[str] = None
    total_tracks: int
    cover_url: str
    listen_count: int

class AdvancedAlbum(BaseModel):
    name: str
    artists: List[SimpleArtist]
    release_date: str
    total_tracks: int
    image_url: str
    popularity: int
    listen_count: int
    tracks: List[SimpleTrack]
    album_type: str
    versions: List[AlbumVersion] = []

class AdvancedArtist(BaseModel):
    spotify_id: str
    name: str
    image_url: str
    followers: int = 0
    genres: List[str] = []
    popularity: int = 0
    listen_count: int
    albums: List[SimpleAlbum]
    tracks: List[SimpleTrack]


class SearchResultItem(BaseModel):
    spotify_id: str
    name: str
    image_url: str
    type: str
    secondary_info: str = ""

class SearchResponse(BaseModel):
    tracks: List[SearchResultItem] = []
    artists: List[SearchResultItem] = []
    albums: List[SearchResultItem] = []

