import StatBlock from "../ui/StatBlock";
import ElementBlock from "../ui/ElementBlock";

import { usePlayerDetails } from "../../hooks/usePlayerDetails";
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
      <div className={styles.nowPlaying}>
        <StatBlock title="Player" value={error.valueOf()} />
      </div>
    );

  if (isLoading) return;

  const nothingPlaying = songName === "Nothing Playing";
  const source = contextType
    ? contextType.charAt(0).toUpperCase() + contextType.slice(1)
    : null;

  return (
    <>
      <div className={`${styles.nowPlaying} d-none d-md-flex`}>
        <div className={styles.track}>
          <StatBlock
            url={songUrl}
            imageUrl={imageUrl}
            title={nothingPlaying ? "Nothing playing" : artistName}
            value={nothingPlaying ? "-" : songName}
          />
        </div>
        <div className={styles.meta}>
          {!nothingPlaying && (
            <Status text={isPlaying ? "Playing" : "Paused"} status={isPlaying ? "activated" : "deactivated"} />
          )}
          {source &&
            (contextUrl ? (
              <a className={styles.source} href={contextUrl} target="_blank" rel="noreferrer">
                From {source.toLowerCase()}
              </a>
            ) : (
              <span className={styles.source}>From {source.toLowerCase()}</span>
            ))}
          <Status text="Shuffle" status={shuffleState.valueOf() ? "activated" : "deactivated"} />
          <Status text="Repeat" status={repeatState == "off" ? "deactivated" : "activated"} />
          <Status text={deviceType.valueOf()} status="neutral" />
          {isExplicit && <Status text="Explicit" status="neutral" />}
        </div>
      </div>

      {!nothingPlaying && (
        <div className="d-md-none mb-4">
          <ElementBlock
            image={imageUrl}
            title={songName}
            title_url={songUrl}
            label={[{ name: artistName }]}
          />
        </div>
      )}

      {!nothingPlaying && (
        <div className="row mb-4 d-md-none">
          <div className="col d-flex gap-2 flex-wrap">
            <Status
              text={isPlaying ? "Now Playing" : "Paused"}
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
            {isExplicit && <Status text="Explicit" status="neutral" />}
          </div>
        </div>
      )}

    </>
  );
};

export default PlayingStatus;
