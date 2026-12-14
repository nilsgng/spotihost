import { FaDatabase } from "react-icons/fa";
import StatBlock from "../ui/StatBlock";
import useDatabaseStats from "../../hooks/useDatabaseStats";

const StatsDatabaseEntriesBlock = () => {
  const { totalEntries, loading, error } = useDatabaseStats();

  if (error) {
    return (
      <StatBlock
        icon={<FaDatabase />}
        title="Listens stored"
        value="Unavailable"
      />
    );
  }

  return (
    <StatBlock
      icon={<FaDatabase />}
      title="Listens stored"
      value={totalEntries.toString()}
      loading={loading}
    />
  );
};

export default StatsDatabaseEntriesBlock;
