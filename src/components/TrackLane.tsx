import type { SyntheticEvent } from "react";
import type { Track, TrackPatch } from "../types";

type TrackLaneProps = {
  track: Track;
  selected: boolean;
  dimmed: boolean;
  onSelect: () => void;
  onChange: (patch: TrackPatch) => void;
};

function formatGainDb(db: number): string {
  const rounded = Math.round(db * 10) / 10;
  if (rounded <= -60) return "-∞ dB";
  const sign = rounded > 0 ? "+" : "";
  return `${sign}${rounded.toFixed(1)} dB`;
}

function formatPan(pan: number): string {
  if (Math.abs(pan) < 0.02) return "C";
  if (pan < 0) return `L${Math.round(Math.abs(pan) * 100)}`;
  return `R${Math.round(pan * 100)}`;
}

export function TrackLane({
  track,
  selected,
  dimmed,
  onSelect,
  onChange,
}: TrackLaneProps) {
  const stop = (event: SyntheticEvent) => {
    event.stopPropagation();
  };

  return (
    <div
      className={`track-lane${selected ? " track-lane--selected" : ""}${dimmed ? " track-lane--dimmed" : ""}${track.muted ? " track-lane--muted" : ""}`}
      style={{ ["--track-color" as string]: track.color }}
      onClick={onSelect}
      role="listitem"
      aria-label={`${track.name}, ${track.channelMode}`}
      aria-selected={selected}
    >
      <div className="track-lane__header" onClick={onSelect}>
        <div className="track-lane__top">
          <span className="track-lane__index" aria-hidden="true">
            {track.name.replace("Track ", "")}
          </span>
          <div className="track-lane__meta">
            <span className="track-lane__name">{track.name}</span>
            <span className="track-lane__mode">{track.channelMode}</span>
          </div>
        </div>

        <div className="track-lane__toggles" role="group" aria-label="Track mute solo record">
          <button
            type="button"
            className={`track-lane__btn track-lane__btn--mute${track.muted ? " is-active" : ""}`}
            aria-pressed={track.muted}
            title="Mute"
            onClick={(event) => {
              stop(event);
              onChange({ muted: !track.muted });
            }}
          >
            M
          </button>
          <button
            type="button"
            className={`track-lane__btn track-lane__btn--solo${track.solo ? " is-active" : ""}`}
            aria-pressed={track.solo}
            title="Solo"
            onClick={(event) => {
              stop(event);
              onChange({ solo: !track.solo });
            }}
          >
            S
          </button>
          <button
            type="button"
            className={`track-lane__btn track-lane__btn--rec${track.recordArmed ? " is-active" : ""}`}
            aria-pressed={track.recordArmed}
            title="Record arm"
            onClick={(event) => {
              stop(event);
              onChange({ recordArmed: !track.recordArmed });
            }}
          >
            R
          </button>
        </div>

        <label className="track-lane__control" onClick={stop} onPointerDown={stop}>
          <span className="track-lane__control-label">
            Level <strong>{formatGainDb(track.gainDb)}</strong>
          </span>
          <input
            className="track-lane__fader"
            type="range"
            min={-60}
            max={12}
            step={0.1}
            value={track.gainDb}
            aria-label={`${track.name} level`}
            onChange={(event) => onChange({ gainDb: Number(event.target.value) })}
          />
        </label>

        <label className="track-lane__control" onClick={stop} onPointerDown={stop}>
          <span className="track-lane__control-label">
            Pan <strong>{formatPan(track.pan)}</strong>
          </span>
          <div className="track-lane__pan-row">
            <span aria-hidden="true">L</span>
            <input
              className="track-lane__pan"
              type="range"
              min={-1}
              max={1}
              step={0.01}
              value={track.pan}
              aria-label={`${track.name} pan`}
              onChange={(event) => onChange({ pan: Number(event.target.value) })}
              onDoubleClick={() => onChange({ pan: 0 })}
            />
            <span aria-hidden="true">R</span>
          </div>
        </label>
      </div>

      <div className="track-lane__canvas">
        <div className="track-lane__grid" aria-hidden="true" />
        <div className="track-lane__empty">Empty lane — clips appear here after import</div>
      </div>
    </div>
  );
}
