import React from "react";
import { useParams } from "react-router-dom";
import detailStyles from "../styles/detail.module.scss";
import pageStyles from "../styles/page.module.scss";
import { useArtistDetails } from "../hooks/useArtistDetails";
import Separator from "../components/ui/Separator";
import { SpotifyButton } from "../components/ui/SpotifyButton";
import { formatFollowers } from "../utils/utils";
import { TrackBreadcrumb } from "../components/ui/Breadcrumbs";
import ElementBlock from "../components/ui/ElementBlock";
import {
  SkipRatePieDiagram,
  CompletionRatePieDiagram,
} from "../components/charts/PieDiagrams";
import ContentBlock from "../components/ui/ContentBlock";
import DateRangePicker from "../components/blocks/DateRangePicker";
import { ArtistPlaysLineDiagram } from "../components/charts/PlaysLineDiagrams";
import {
  DayOfWeekBarDiagram,
  MonthBarDiagram,
  YearBarDiagram,
} from "../components/charts/PlaysBarDiagrams";
import Status from "../components/ui/Status";
import { ListSheet, ShowAllButton } from "../components/ui/ListSheet";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { useListSheet } from "../hooks/useListSheet";
import type { SimpleTrack, SimpleAlbum } from "../types/types";

const MOBILE_LIST_LIMIT = 5;

const Artist: React.FC = () => {
  const { spotify_id } = useParams<{ spotify_id: string }>();
  const { artist, loading, error } = useArtistDetails(spotify_id);
  const isMobile = useMediaQuery("(max-width: 767.98px)");
  const sheet = useListSheet();

  if (loading) return <div className="container">Loading...</div>;
  if (error) return <div className="container text-danger">{error}</div>;
  if (!artist) return <div className="container">Artist not found</div>;

  const MAX_DISPLAY_ITEMS = 50;

  const listLimit = isMobile ? MOBILE_LIST_LIMIT : MAX_DISPLAY_ITEMS;

  const displayedTracks = artist.tracks.slice(0, listLimit);
  const hasMoreTracks = !isMobile && artist.tracks.length > MAX_DISPLAY_ITEMS;
  const showAllTracks = isMobile && artist.tracks.length > MOBILE_LIST_LIMIT;

  const displayedAlbums = artist.albums.slice(0, listLimit);
  const hasMoreAlbums = !isMobile && artist.albums.length > MAX_DISPLAY_ITEMS;
  const showAllAlbums = isMobile && artist.albums.length > MOBILE_LIST_LIMIT;

  const renderTrack = (track: SimpleTrack, rank?: number) => (
    <ElementBlock
      key={track.spotify_id}
      number={rank}
      image={track.cover_url}
      title={track.name}
      title_url={`/track/${track.spotify_id}`}
      label={track.artists}
      stat={track.listen_count != 0 ? (rank ? `${track.listen_count}` : `${track.listen_count} Listens`) : ""}
    />
  );

  const renderAlbum = (album: SimpleAlbum, rank?: number) => (
    <ElementBlock
      key={album.spotify_id}
      number={rank}
      image={album.cover_url}
      title={album.name}
      title_url={`/album/${album.spotify_id}`}
      stat={album.listen_count != 0 ? (rank ? `${album.listen_count}` : `${album.listen_count} Listens`) : ""}
    />
  );

  return (
    <div className="container">
      {/* Breadcrumb */}
      <TrackBreadcrumb
        item1={{
          name: artist.name,
          type: "artist",
          spotify_id: artist.spotify_id,
        }}
      />

      {/* Hero Section */}
      <div className={pageStyles.pageHeader}>
        <div className="row align-items-center g-4">
          <div className="col-auto">
            <img
              src={artist.image_url}
              alt={artist.name}
              className={`rounded-3 shadow ${detailStyles.detailImage}`}
            />
          </div>
          <div className="col">
            <div className="d-flex flex-column gap-2">
              <h1 className="fw-bold mb-0">{artist.name}</h1>

              <div className="d-flex align-items-center gap-3 mt-2">
                <SpotifyButton type="artist" spotifyId={spotify_id} />
              </div>

              <div className="d-flex flex-wrap gap-4 mt-3 small">
                <div>
                  <strong>Followers</strong>: {formatFollowers(artist.followers)}
                </div>
                <div>
                  <strong>Popularity</strong>: {artist.popularity}/100
                </div>
                <div>
                  <strong>Listens</strong>: {artist.listen_count}
                </div>
              </div>

              {artist.genres && artist.genres.length > 0 && (
                <div className="d-flex gap-2 flex-wrap mt-3">
                  {artist.genres.map((genre) => (
                    <Status key={genre} text={genre} status="neutral" />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <Separator />

      {/* Stats Section */}
      <div className="mb-4">
        <h2 className={detailStyles.detailSectionHeader}>Activity</h2>
        <div className={`row ${pageStyles.pageSection}`}>
          <div className="col date-range-picker">
            <DateRangePicker />
          </div>
        </div>

        <div className="row g-4">
          {/* Listening Activity */}
          <div className="col-12">
            <ContentBlock title="Listening Activity">
              <ArtistPlaysLineDiagram
                artistId={spotify_id!}
                artistName={artist.name}
              />
            </ContentBlock>
          </div>

          {/* Top Tracks */}
          <div className="col-12 col-lg-6">
            <h2 className={detailStyles.detailSectionHeader}>Top Tracks</h2>
            <div className="d-flex flex-column gap-2">
              {displayedTracks.map((track) => renderTrack(track))}
            </div>
            {showAllTracks && (
              <ShowAllButton count={artist.tracks.length} onClick={() => sheet.open("tracks")} />
            )}
            {hasMoreTracks && (
              <div className="text-center text-custom-muted mt-2 small">...</div>
            )}
          </div>

          {/* Top Albums */}
          <div className="col-12 col-lg-6">
            <h2 className={detailStyles.detailSectionHeader}>Top Albums</h2>
            <div className="d-flex flex-column gap-2">
              {displayedAlbums.map((album) => renderAlbum(album))}
            </div>
            {showAllAlbums && (
              <ShowAllButton count={artist.albums.length} onClick={() => sheet.open("albums")} />
            )}
            {hasMoreAlbums && (
              <div className="text-center text-custom-muted mt-2 small">...</div>
            )}
          </div>

          {/* Pie Charts */}
          <div className="col-12 col-lg-6">
            <ContentBlock title="Skip Rate - Alltime">
              <SkipRatePieDiagram
                height={500}
                donut={true}
                filters={{ artistId: spotify_id }}
                allTime
              />
            </ContentBlock>
          </div>
          <div className="col-12 col-lg-6">
            <ContentBlock title="Completion Rate - Alltime">
              <CompletionRatePieDiagram
                height={500}
                donut={true}
                filters={{ artistId: spotify_id }}
                allTime
              />
            </ContentBlock>
          </div>

          {/* Bar Charts */}
          <div className="col-12 col-md-6 col-lg-4">
            <ContentBlock title="Plays per Day - Alltime">
              <DayOfWeekBarDiagram artistId={spotify_id} allTime />
            </ContentBlock>
          </div>
          <div className="col-12 col-md-6 col-lg-4">
            <ContentBlock title="Plays per Month - Alltime">
              <MonthBarDiagram artistId={spotify_id} allTime />
            </ContentBlock>
          </div>
          <div className="col-12 col-md-6 col-lg-4">
            <ContentBlock title="Plays per Year - Alltime">
              <YearBarDiagram artistId={spotify_id} allTime />
            </ContentBlock>
          </div>
        </div>
      </div>

      <ListSheet
        open={isMobile && sheet.active === "tracks"}
        title="Top Tracks"
        subtitle={artist.name}
        onClose={sheet.close}
      >
        <div className="d-flex flex-column gap-2">{artist.tracks.map((track, i) => renderTrack(track, i + 1))}</div>
      </ListSheet>

      <ListSheet
        open={isMobile && sheet.active === "albums"}
        title="Top Albums"
        subtitle={artist.name}
        onClose={sheet.close}
      >
        <div className="d-flex flex-column gap-2">{artist.albums.map((album, i) => renderAlbum(album, i + 1))}</div>
      </ListSheet>
    </div>
  );
};

export default Artist;
