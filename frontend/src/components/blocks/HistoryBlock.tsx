import { type FC } from "react";
import { useRecentListens } from "../../hooks/useRecentListens";
import type { Listen } from "../../types/types";
import ContentBlock from "../ui/ContentBlock";
import ElementBlock from "../ui/ElementBlock";

interface HistoryBlockProps {
  className?: string;
  listClassName?: string;
}

const HistoryBlock: FC<HistoryBlockProps> = ({ className = "", listClassName = "" }) => {
  const { listens, loading } = useRecentListens(30);

  if (listens.length === 0 && !loading) {
    return (
      <ContentBlock title="Recently played" className={className}>
        <div className="text-custom-muted small">No listens today</div>
      </ContentBlock>
    );
  }

  return (
    <ContentBlock title="Recently played" loading={loading} className={className}>
      <div className={`d-flex flex-column ${listClassName}`}>
        {listens.map((listen: Listen) => (
          <ElementBlock
            key={listen.listen_id}
            image={listen.cover_url}
            title={listen.track_name}
            title_url={`/track/${listen.track_spotify_id}`}
            label={listen.artists}
            stat={listen.formatted_time}
          />
        ))}
      </div>
    </ContentBlock>
  );
};

export default HistoryBlock;
