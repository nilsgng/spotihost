import { type FC } from "react";
import { FaUsers } from "react-icons/fa";
import StatBlock from "../ui/StatBlock";
import { useListenedArtists } from "../../hooks/useListenedArtists";
import type { DateRangeKey } from "../../types/charts";

interface StatsArtistsBlockProps {
  startDate: string;
  endDate: string;
  selectedRange: DateRangeKey;
}

const StatsArtistsBlock: FC<StatsArtistsBlockProps> = ({
  startDate,
  endDate,
  selectedRange,
}) => {
  const { artistCount, previousArtistCount, loading, error } =
    useListenedArtists(startDate, endDate, selectedRange);

  if (error) {
    return (
      <StatBlock
        icon={<FaUsers />}
        title="Artists listened"
        value={error.valueOf()}
      />
    );
  }

  const change = artistCount - previousArtistCount;

  return (
    <StatBlock
      icon={<FaUsers />}
      title="Artists listened"
      value={artistCount.toString()}
      change={change !== 0 ? change : undefined}
      loading={loading}
    />
  );
};

export default StatsArtistsBlock;
