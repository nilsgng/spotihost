import React from "react";
import pageStyles from "../styles/page.module.scss";
import {
  CompletionRatePieDiagram,
  SkipRatePieDiagram,
  PlatformPieDiagram,
  ContextPieDiagram,
} from "../components/charts/PieDiagrams";
import ContentBlock from "../components/ui/ContentBlock";
import { TotalPlaysLineDiagram } from "../components/charts/PlaysLineDiagrams";
import { HeatmapDiagram } from "../components/charts/HeatmapDiagram";
import DateRangePicker from "../components/blocks/DateRangePicker";
import { AlbumReleaseYearLineDiagram } from "../components/charts/AlbumYearLineDiagram";
import { AvgSongLengthLineDiagram } from "../components/charts/AvgSongLengthLineDiagram";

const Analytics: React.FC = () => {
  return (
    <div className="container">
      {/* Header */}
      <div className={pageStyles.pageHeader}>
        <h1>Analytics</h1>
      </div>


      <aside className={pageStyles.note}>
        <h2 className={pageStyles.noteTitle}>Where these stats come from</h2>
        <p>
          Skip rate, completion rate and listens per platform come from your
          Spotify history imports. Listens per context comes from listens
          fetched live. Import your history every few weeks to keep them
          accurate; listens are merged automatically.
        </p>
      </aside>

      <div className={`row ${pageStyles.pageSection}`}>
        <div className="col">
          <DateRangePicker />
        </div>
      </div>

      <div className="row g-4 mb-4">
        {/* Total Minutes */}
        <div className="col-12">
          <ContentBlock title="Number of Listens">
            <TotalPlaysLineDiagram />
          </ContentBlock>
        </div>


        <div className="col-12">
          <ContentBlock title="Listening Activity" overflowVisible>
            <HeatmapDiagram />
          </ContentBlock>
        </div>


        {/* Average Charts */}
        <div className="col-12 col-lg-6">
          <ContentBlock title="Average Album Release Date">
            <AlbumReleaseYearLineDiagram />
          </ContentBlock>
        </div>

        <div className="col-12 col-lg-6">
          <ContentBlock title="Average Song Length">
            <AvgSongLengthLineDiagram />
          </ContentBlock>
        </div>


        {/* Pie Charts */}
        <div className="col-12 col-lg-6">
          <ContentBlock title="Skip Rate">
            <SkipRatePieDiagram height={380} donut={true} />
          </ContentBlock>
        </div>

        <div className="col-12 col-lg-6">
          <ContentBlock title="Completion Rate">
            <CompletionRatePieDiagram height={380} donut={true} />
          </ContentBlock>
        </div>

        <div className="col-12 col-lg-6">
          <ContentBlock title="Listens per Platform">
            <PlatformPieDiagram height={380} donut={true} />
          </ContentBlock>
        </div>

        <div className="col-12 col-lg-6">
          <ContentBlock title="Listens per Context">
            <ContextPieDiagram height={380} donut={true} />
          </ContentBlock>
        </div>
      </div>

    </div>
  );
};

export default Analytics;
