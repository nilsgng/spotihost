import { type FC } from "react";
import pageStyles from "../styles/page.module.scss";
import styles from "./Dashboard.module.scss";
import { useNavigate } from "react-router-dom";
import { useDateRange } from "../hooks/useDateRange";

import DateRangePicker from "../components/blocks/DateRangePicker";
import Separator from "../components/ui/Separator";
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
      {/* Header */}
      <div className={pageStyles.pageHeader}>
        <h1>Dashboard</h1>
      </div>

      <div className={`row ${pageStyles.pageSection}`}>
        <div className="col">
          <DateRangePicker />
        </div>
      </div>

      <Separator />

      {/* Playing Status */}
      {playerActive && (
        <div className="mb-4">
          <PlayingStatus />
        </div>
      )}

      <div className="row g-3 mb-4">
        <div className="col-6 col-md-4">
          <StatsStreakBlock />
        </div>
        <div className="col-6 col-md-4">
          <StatsPlaysBlock startDate={startISO} endDate={endISO} selectedRange={selectedRange} />
        </div>
        <div className="col-6 col-md-4">
          <StatsMinutesBlock startDate={startISO} endDate={endISO} />
        </div>
        <div className="col-6 col-md-4">
          <StatsArtistsBlock startDate={startISO} endDate={endISO} selectedRange={selectedRange} />
        </div>
        <div className="col-6 col-md-4">
          <StatsDatabaseEntriesBlock />
        </div>
        <div className="col-6 col-md-4">
          <StatsLastActiveBlock />
        </div>
      </div>

      <div className={styles.layout}>
        <div className="d-flex flex-column gap-4 min-w-0">
          <ContentBlock title="Total Minutes Listened">
            <TotalMinutesLineDiagram />
          </ContentBlock>

          <div className="row g-4">
            {rankings.map((type) => (
              <div key={type} className="col-12 col-md-4">
                <TopRankingBlock
                  className="h-100 d-flex flex-column"
                  type={type}
                  limit={5}
                  startDate={startISO}
                  endDate={endISO}
                  buttonLabel="Show more"
                  onButtonClick={() => navigate(`/top/${type}`)}
                />
              </div>
            ))}
          </div>
        </div>

        <div className={styles.history}>
          <HistoryBlock listClassName={styles.historyList} />
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
