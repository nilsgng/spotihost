import { type CSSProperties, type FC } from "react";
import ContentBlock from "../ui/ContentBlock";
import ElementBlock from "../ui/ElementBlock";
import { useFetch } from "../../hooks/useFetch";

import type {
  SimpleArtist,
  SimpleTrack,
  SimpleAlbum,
  RankingType,
  ArtistLink,
} from "../../types/types";

interface TopRankingBlockProps {
  type: RankingType;
  limit?: number;
  startDate: string;
  endDate: string;
  buttonLabel?: string;
  onButtonClick?: () => void;
  style?: CSSProperties;
  className?: string;
}

const TopRankingBlock: FC<TopRankingBlockProps> = ({
  type,
  limit = 5,
  startDate,
  endDate,
  buttonLabel,
  onButtonClick,
  style,
  className = "",
}) => {
  const titles: Record<RankingType, string> = {
    artists: "Top artists",
    tracks: "Top songs",
    albums: "Top albums",
  };
  const title = titles[type];

  const result = useFetch<(SimpleArtist | SimpleTrack | SimpleAlbum)[]>(
    `/api/top/top-${type}?${new URLSearchParams({
      start: startDate,
      end: endDate,
      limit: String(limit),
    })}`,
    `Failed to load ${type}`,
  );
  const data = result.data ?? [];
  const { loading, error } = result;

  const getItemDetails = (item: SimpleArtist | SimpleTrack | SimpleAlbum) => {
    let title_url: string | undefined;
    let image: string | undefined;
    let label: ArtistLink[] | undefined;

    if (type === "artists") {
      const artist = item as SimpleArtist;
      title_url = `/artist/${artist.spotify_id}`;
      image = artist.image_url;
    } else if (type === "tracks") {
      const track = item as SimpleTrack;
      title_url = `/track/${track.spotify_id}`;
      image = track.cover_url;
      label = track.artists;
    } else if (type === "albums") {
      const album = item as SimpleAlbum;
      title_url = `/album/${album.spotify_id}`;
      image = album.cover_url;
      label = album.artists;
    }

    return { title_url, image, label };
  };

  // Render Loading or Empty State
  const renderStatusMessage = (message: string) => (
    <div className="text-custom-muted small">
      {message}
    </div>
  );

  return (
    <ContentBlock
      title={title}
      buttonLabel={buttonLabel}
      onButtonClick={onButtonClick}
      loading={loading}
      className={className}
      style={style}
    >
      {error ? (
        renderStatusMessage("Error loading data")
      ) : data.length === 0 && !loading ? (
        renderStatusMessage("No data found")
      ) : (
        <div className="d-flex flex-column">
          {data.map((item, index) => {
            const { title_url, image, label } = getItemDetails(item);
            const key = (item as SimpleTrack | SimpleAlbum | SimpleArtist)
              .spotify_id;

            return (
              <ElementBlock
                key={key}
                image={image}
                title={item.name}
                title_url={title_url}
                label={label}
                number={index + 1}
                stat={`${item.listen_count} plays`}
              />
            );
          })}
        </div>
      )}
    </ContentBlock>
  );
};

export default TopRankingBlock;
