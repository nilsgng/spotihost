import StatBlock from "../ui/StatBlock";

import { usePlayerDetails } from "../../hooks/usePlayerDetails";
import { FaFile, FaUsers } from "react-icons/fa";
import Status from "../ui/Status";
import styles from "./PlayingStatusRow.module.scss";

const PlayingStatus = () => {
  const {
    isLoading,
    error,
    isPlaying,
    shuffleState,
    repeatState,
    deviceType,
    songName,
    artistName,
    imageUrl,
    isExplicit,
    songUrl,
    contextType,
    contextUrl,
  } = usePlayerDetails();

  if (error)
    return (
      <>
        <div className="row mb-4">
          <div className="col">
            <StatBlock title=" " value={error.valueOf()}></StatBlock>
          </div>
        </div>
      </>
    );

  if (isLoading) return;

  const nothingPlaying = songName === "Nothing Playing";

  return (
    <>
      <div className="row g-3 mb-3 d-none d-md-flex">
        <div className="col-md-4">
          <StatBlock
            url={songUrl}
            imageUrl={imageUrl}
            title={
              nothingPlaying
                ? "Nothing Playing"
                : isPlaying
                  ? "Currently Playing"
                  : "Currently Paused"
            }
            value={nothingPlaying ? "-" : songName}
            extra={
              <div className="d-flex gap-3">
                <Status
                  text="Shuffle"
                  status={shuffleState.valueOf() ? "activated" : "deactivated"}
                />
                <Status
                  text="Repeat"
                  status={repeatState == "off" ? "deactivated" : "activated"}
                />
                <Status text={deviceType.valueOf()} status="neutral" />
                {isExplicit && <Status text="Explicit" status="neutral" />}
              </div>
            }
          />
        </div>
        <div className="col-md-4">
          <StatBlock icon={<FaUsers />} title="Artist" value={artistName} />
        </div>
        <div className="col-md-4">
          <StatBlock
            url={contextUrl}
            icon={<FaFile />}
            title="Source"
            value={
              contextType
                ? contextType.charAt(0).toUpperCase() + contextType.slice(1)
                : "-"
            }
          />
        </div>
      </div>

      {!nothingPlaying && (
        <div className={`${styles.mobileTile} d-md-none`}>
          <div
            className={styles.mobileCover}
            style={imageUrl ? { backgroundImage: `url(${imageUrl})` } : undefined}
            role="img"
            aria-label={`${songName} cover art`}
          />
          <div className={styles.mobileText}>
            {songUrl ? (
              <a className={styles.mobileSong} href={songUrl} target="_blank" rel="noreferrer">
                {songName}
              </a>
            ) : (
              <span className={styles.mobileSong}>{songName}</span>
            )}
            <div className={styles.mobileArtist}>{artistName}</div>
            <div className={styles.mobileStatus}>
              <Status
                text={isPlaying ? "Playing" : "Paused"}
                status={isPlaying ? "activated" : "deactivated"}
              />
              <Status
                text="Shuffle"
                status={shuffleState.valueOf() ? "activated" : "deactivated"}
              />
              <Status
                text="Repeat"
                status={repeatState == "off" ? "deactivated" : "activated"}
              />
              <Status text={deviceType.valueOf()} status="neutral" />
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default PlayingStatus;
