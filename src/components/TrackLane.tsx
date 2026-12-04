import type { Track } from "../types";

type TrackLaneProps = {
  track: Track;
  selected: boolean;
  onSelect: () => void;
};

export function TrackLane({ track, selected, onSelect }: TrackLaneProps) {
  return (
    <div
      className={`track-lane${selected ? " track-lane--selected" : ""}`}
      style={{ ["--track-color" as string]: track.color }}
      onClick={onSelect}
      role="listitem"
      aria-label={`${track.name}, ${track.channelMode}`}
      aria-selected={selected}
    >
      <div className="track-lane__header">
        <span className="track-lane__swatch" aria-hidden="true" />
        <div className="track-lane__meta">
          <span className="track-lane__name">{track.name}</span>
          <span className="track-lane__mode">{track.channelMode}</span>
        </div>
        <div className="track-lane__meters" aria-hidden="true">
          <span />
          {track.channelMode === "stereo" ? <span /> : null}
        </div>
      </div>
      <div className="track-lane__canvas">
        <div className="track-lane__empty">
          Drop clips here later — empty lane ready for editing
        </div>
      </div>
    </div>
  );
}
