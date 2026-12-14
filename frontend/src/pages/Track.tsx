import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import detailStyles from "../styles/detail.module.scss";
import pageStyles from "../styles/page.module.scss";
import { useTrackDetails } from "../hooks/useTrackDetails";
import ElementBlock from "../components/ui/ElementBlock";
import Separator from "../components/ui/Separator";
import { SpotifyButton } from "../components/ui/SpotifyButton";
import { TrackBreadcrumb } from "../components/ui/Breadcrumbs";
import { capitalizeFirstChar, formatDuration } from "../utils/utils";
import DateRangePicker from "../components/blocks/DateRangePicker";
import {
  SkipRatePieDiagram,
  CompletionRatePieDiagram,
} from "../components/charts/PieDiagrams";
import {
  DayOfWeekBarDiagram,
  MonthBarDiagram,
  YearBarDiagram,
} from "../components/charts/PlaysBarDiagrams";
import { TrackPlaysLineDiagram } from "../components/charts/PlaysLineDiagrams";
import ContentBlock from "../components/ui/ContentBlock";
import type { TrackVersion } from "../types/types";
import { ListSheet, ShowAllButton } from "../components/ui/ListSheet";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { useListSheet } from "../hooks/useListSheet";

const VERSIONS_PREVIEW_COUNT = 4;
const MOBILE_VERSIONS_COUNT = 5;

const getVersionLabel = (version: TrackVersion) => {
  const parts = [
    version.album_type ? capitalizeFirstChar(version.album_type) : null,
    version.release_date ? version.release_date.slice(0, 4) : null,
  ].filter((part): part is string => !!part);

  return parts.length > 0 ? [{ name: parts.join(" · "), url: "" }] : undefined;
};

const groupVersionsByAlbum = (versions: TrackVersion[]): TrackVersion[] => {
  const byAlbum = new Map<string, TrackVersion>();
  for (const version of versions) {
    const key = version.album_spotify_id ?? version.spotify_id;
    const existing = byAlbum.get(key);
    byAlbum.set(
      key,
      existing
        ? {
            ...existing,
            listen_count: existing.listen_count + version.listen_count,
          }
        : version,
    );
  }
  return [...byAlbum.values()];
};

const Track = () => {
  const { spotify_id } = useParams<{ spotify_id: string }>();
  const { track, loading, error } = useTrackDetails(spotify_id);
  const [showAllVersions, setShowAllVersions] = useState(false);
  const isMobile = useMediaQuery("(max-width: 767.98px)");
  const sheet = useListSheet();

  if (loading) return <div className="container">Loading...</div>;
  if (error) return <div className="container text-danger">{error}</div>;
  if (!track) return <div className="container">Track not found</div>;

  const isSingleArtist = track.artists.length === 1;
  const artistOuterColClass = isSingleArtist ? "col-lg-6" : "col-lg-7";
  const albumOuterColClass = isSingleArtist ? "col-lg-6" : "col-lg-5";
  const artistItemColClass = isSingleArtist ? "col-12" : "col-6";

  const versions = groupVersionsByAlbum(track.versions ?? []);
  const hasMultipleVersions = versions.length > 1;
  const visibleVersions = isMobile
    ? versions.slice(0, MOBILE_VERSIONS_COUNT)
    : showAllVersions
      ? versions
      : versions.slice(0, VERSIONS_PREVIEW_COUNT);
  const showVersionsSheet = isMobile && hasMultipleVersions && versions.length > MOBILE_VERSIONS_COUNT;

  const renderVersion = (version: TrackVersion) => (
    <ElementBlock
      key={version.spotify_id}
      image={version.cover_url}
      title={version.album_name ?? version.name}
      title_url={version.album_spotify_id ? `/album/${version.album_spotify_id}` : undefined}
      label={getVersionLabel(version)}
      stat={`${version.listen_count} Listens`}
    />
  );

  return (
    <div className="container">
      {/* Breadcrumb */}
      <TrackBreadcrumb
        item1={{
          name: track.album.name,
          type: "album",
          spotify_id: track.album.spotify_id,
        }}
        item2={track.name}
      />

      {/* Hero Section */}
      <div className={pageStyles.pageHeader}>
        <div className="row align-items-center g-4">
          <div className="col-auto">
            <img
              src={track.image_url}
              alt={track.name}
              className={`rounded-3 shadow ${detailStyles.detailImage}`}
            />
          </div>
          <div className="col">
            <div className="d-flex flex-column gap-2">
              <h1 className="fw-bold mb-0">{track.name}</h1>

              <div className="d-flex flex-wrap gap-2">
                {track.artists.map((artist, index) => (
                  <span key={artist.spotify_id}>
                    <Link
                      to={`/artist/${artist.spotify_id}`}
                      className="hover-underline text-reset"
                    >
                      {artist.name}
                    </Link>
                    {index < track.artists.length - 1 && ", "}
                  </span>
                ))}
              </div>

              <div className="d-flex align-items-center gap-3 mt-2">
                <SpotifyButton type="track" spotifyId={spotify_id} />
              </div>

              <div className="d-flex flex-wrap gap-4 mt-3 small">
                <div>
                  <span className="fw-bold">Duration</span>:{" "}
                  {formatDuration(track.duration_s)}
                </div>
                <div>
                  <span className="fw-bold">Popularity</span>:{" "}
                  {track.popularity}
                  /100
                </div>
                <div>
                  <span className="fw-bold">Listens</span>: {track.listen_count}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Separator />

      {/* Artists & Album Section */}
      <div className="row g-4 mb-4">
        <div className={`col-12 ${artistOuterColClass}`}>
          <h2 className={detailStyles.detailSectionHeader}>Artists</h2>
          <div className="row g-2">
            {track.artists.map((artist) => (
              <div className={artistItemColClass} key={artist.spotify_id}>
                <ElementBlock
                  image={artist.image_url}
                  title={artist.name}
                  title_url={`/artist/${artist.spotify_id}`}
                  stat={`${artist.listen_count} Listens`}
                />
              </div>
            ))}
          </div>
        </div>

        <div className={`col-12 ${albumOuterColClass}`}>
          <h2 className={detailStyles.detailSectionHeader}>Appears on</h2>
          <div className="d-flex flex-column gap-2">
            {hasMultipleVersions ? (
              visibleVersions.map(renderVersion)
            ) : (
              <ElementBlock
                key={track.album.spotify_id}
                image={track.album.cover_url}
                title={track.album.name}
                title_url={`/album/${track.album.spotify_id}`}
                label={track.album.artists}
                stat={`${track.album.listen_count} Listens`}
              />
            )}
          </div>
          {showVersionsSheet && (
            <ShowAllButton count={versions.length} onClick={() => sheet.open("versions")} />
          )}
          {!isMobile && hasMultipleVersions && versions.length > VERSIONS_PREVIEW_COUNT && (
            <div className="d-flex justify-content-end mt-2">
              <button
                type="button"
                className="btn btn-sm btn-outline-custom"
                onClick={() => setShowAllVersions((prev) => !prev)}
              >
                {showAllVersions ? "Show less" : `Show all ${versions.length}`}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Stats Section */}
      <div className="mb-4">
        <div className={`row ${pageStyles.pageSection}`}>
          <div className="col date-range-picker">
            <DateRangePicker />
          </div>
        </div>

        <div className="row g-4">
          {/* Listening Activity - Full Width */}
          <div className="col-12">
            <ContentBlock title="Listening Activity">
              <TrackPlaysLineDiagram
                trackId={spotify_id!}
                trackName={track.name}
              />
            </ContentBlock>
          </div>

          {/* Pie Charts */}
          <div className="col-12 col-lg-6">
            <ContentBlock title="Skip Rate - Alltime">
              <SkipRatePieDiagram
                donut={true}
                filters={{ trackId: spotify_id }}
                height={500}
                allTime
              />
            </ContentBlock>
          </div>
          <div className="col-12 col-lg-6">
            <ContentBlock title="Completion Rate - Alltime">
              <CompletionRatePieDiagram
                donut={true}
                filters={{ trackId: spotify_id }}
                height={500}
                allTime
              />
            </ContentBlock>
          </div>

          {/* Bar Charts */}
          <div className="col-12 col-md-6 col-lg-4">
            <ContentBlock title="Plays per Day - Alltime">
              <DayOfWeekBarDiagram trackId={spotify_id} allTime />
            </ContentBlock>
          </div>
          <div className="col-12 col-md-6 col-lg-4">
            <ContentBlock title="Plays per Month - Alltime">
              <MonthBarDiagram trackId={spotify_id} allTime />
            </ContentBlock>
          </div>
          <div className="col-12 col-md-6 col-lg-4">
            <ContentBlock title="Plays per Year - Alltime">
              <YearBarDiagram trackId={spotify_id} allTime />
            </ContentBlock>
          </div>
        </div>
      </div>

      <ListSheet
        open={showVersionsSheet && sheet.active === "versions"}
        title="Appears on"
        subtitle={track.name}
        onClose={sheet.close}
      >
        <div className="d-flex flex-column gap-2">{versions.map(renderVersion)}</div>
      </ListSheet>
    </div>
  );
};

export default Track;
