import { type FC } from "react";
import pageStyles from "../styles/page.module.scss";
import styles from "./Dashboard.module.scss";
import { useNavigate } from "react-router-dom";
import { useDateRange } from "../hooks/useDateRange";

import DateRangePicker from "../components/blocks/DateRangePicker";
import PlayingStatus from "../components/blocks/PlayingStatusRow";
import HistoryBlock from "../components/blocks/HistoryBlock";
import TopRankingBlock from "../components/blocks/TopRankingBlock";
import StatsLastActiveBlock from "../components/blocks/StatsLastActiveBlock";
import StatsDatabaseEntriesBlock from "../components/blocks/StatsDatabaseEntriesBlock";
import StatsStreakBlock from "../components/blocks/StatsStreakBlock";
import StatsArtistsBlock from "../components/blocks/StatsArtistsBlock";
import StatsMinutesBlock from "../components/blocks/StatsMinutesBlock";
import StatsPlaysBlock from "../components/blocks/StatsPlaysBlock";
import { usePlayerDetails } from "../hooks/usePlayerDetails";
import ContentBlock from "../components/ui/ContentBlock";
import { TotalMinutesLineDiagram } from "../components/charts/MinutesLineDiagrams";
import type { RankingType } from "../types/types";

const rankings: RankingType[] = ["artists", "tracks", "albums"];

const Dashboard: FC = () => {
  const navigate = useNavigate();
  const { selectedRange, startDate, endDate } = useDateRange();
  const { playerActive } = usePlayerDetails();

  const startISO = startDate.toISOString();
  const endISO = endDate.toISOString();

  return (
    <div className="container">
      <header className={pageStyles.pageHeader}>
        <h1>Dashboard</h1>
        <DateRangePicker />
      </header>

      {playerActive && <PlayingStatus />}

      <div className={styles.stats}>
        <StatsPlaysBlock startDate={startISO} endDate={endISO} selectedRange={selectedRange} />
        <StatsMinutesBlock startDate={startISO} endDate={endISO} />
        <StatsArtistsBlock startDate={startISO} endDate={endISO} selectedRange={selectedRange} />
        <StatsStreakBlock />
        <StatsLastActiveBlock />
        <StatsDatabaseEntriesBlock />
      </div>

      <div className={styles.grid}>
        <div className={styles.chart}>
          <ContentBlock title="Minutes listened">
            <TotalMinutesLineDiagram />
          </ContentBlock>
        </div>

        {rankings.map((type) => (
          <div key={type} className={styles[type]}>
            <TopRankingBlock
              type={type}
              limit={5}
              startDate={startISO}
              endDate={endISO}
              buttonLabel="Show all"
              onButtonClick={() => navigate(`/top/${type}`)}
            />
          </div>
        ))}

        <div className={styles.history}>
          <HistoryBlock listClassName={styles.historyList} />
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
