import { useRecentListens } from "../../hooks/useRecentListens";
import type { Listen } from "../../types/types";
import ContentBlock from "../ui/ContentBlock";
import ElementBlock from "../ui/ElementBlock";

interface HistoryBlockProps {
  listClassName?: string;
}

const HistoryBlock = ({ listClassName = "" }: HistoryBlockProps) => {
  const { listens, loading } = useRecentListens(30);

  if (listens.length === 0 && !loading) {
    return (
      <ContentBlock title={"History"}>
        <div className="p-3 text-secondary">No listens today</div>
      </ContentBlock>
    );
  }

  return (
    <ContentBlock title={"History"} loading={loading}>
      <div className={`d-flex flex-column gap-2 ${listClassName}`}>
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
