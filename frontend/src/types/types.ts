export type RankingType = "artists" | "tracks" | "albums";

export interface ArtistLink {
  name: string;
  url?: string;
}

export interface SimpleArtist {
  artist_id: number;
  spotify_id: string;
  name: string;
  image_url: string;
  listen_count: number;
}

export interface SimpleTrack {
  spotify_id: string;
  name: string;
  cover_url: string;
  listen_count: number;
  artists: ArtistLink[];
}

export interface SimpleAlbum {
  album_id: number;
  spotify_id: string;
  name: string;
  cover_url: string;
  listen_count: number;
  artists: ArtistLink[];
  album_type: string;
}

export interface Listen {
  listen_id: number;
  track_spotify_id: string;
  played_at: string;
  formatted_time: string;
  track_name: string;
  cover_url?: string;
  artists: ArtistLink[];
}

export interface TrackVersion {
  spotify_id: string;
  name: string;
  album_spotify_id: string | null;
  album_name: string | null;
  album_type: string | null;
  release_date: string | null;
  cover_url: string;
  listen_count: number;
}

export interface AdvancedTrack {
  name: string;
  artists: SimpleArtist[];
  album: SimpleAlbum;
  image_url: string;
  duration_s: number;
  popularity: number;
  listen_count: number;
  explicit: boolean;
  versions?: TrackVersion[];
}

export interface AlbumVersion {
  spotify_id: string;
  name: string;
  album_type: string | null;
  release_date: string | null;
  total_tracks: number;
  cover_url: string;
  listen_count: number;
}

export interface AdvancedAlbum {
  name: string;
  artists: SimpleArtist[];
  release_date: string;
  total_tracks: number;
  image_url: string;
  popularity: number;
  listen_count: number;
  tracks: SimpleTrack[];
  album_type: string;
  versions?: AlbumVersion[];
}

export interface AdvancedArtist {
  spotify_id: string;
  name: string;
  image_url: string;
  followers: number;
  genres: string[];
  popularity: number;
  listen_count: number;
  albums: SimpleAlbum[];
  tracks: SimpleTrack[];
}

export interface HealthCheck {
  status: "healthy" | "unhealthy";
  checks: {
    backend: {
      status: "healthy" | "unhealthy";
      timestamp: string;
    };
    database: {
      status: "healthy" | "unhealthy" | "unknown";
      latency_ms: number | null;
      error?: string;
    };
  };
}

export interface SearchResultItem {
  spotify_id: string;
  name: string;
  image_url: string;
  type: "track" | "artist" | "album";
  secondary_info: string;
}

export interface SearchResponse {
  tracks: SearchResultItem[];
  artists: SearchResultItem[];
  albums: SearchResultItem[];
}
