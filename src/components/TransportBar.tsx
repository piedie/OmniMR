import { formatTimecode } from "../audio/format";
import type { TransportState } from "../types";

export { formatTimecode };

type TransportBarProps = {
  state: TransportState;
  currentMs: number;
  horizontalZoom: number;
  projectLengthMs: number;
  recording: boolean;
  canRecord: boolean;
  onPlay: () => void;
  onPause: () => void;
  onStop: () => void;
  onToStart: () => void;
  onToggleRecord: () => void;
  onHorizontalZoomChange: (zoom: number) => void;
};

const MIN_ZOOM = 1;
const MAX_ZOOM = 64;

export function TransportBar({
  state,
  currentMs,
  horizontalZoom,
  projectLengthMs,
  recording,
  canRecord,
  onPlay,
  onPause,
  onStop,
  onToStart,
  onToggleRecord,
  onHorizontalZoomChange,
}: TransportBarProps) {
  const isPlaying = state === "playing";
  const visibleMs = projectLengthMs / Math.max(1, horizontalZoom);

  const setZoom = (next: number) => {
    onHorizontalZoomChange(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, next)));
  };

  const zoomToVisible = (visibleTargetMs: number) => {
    setZoom(Math.max(MIN_ZOOM, projectLengthMs / visibleTargetMs));
  };

  return (
    <div className="transport" role="toolbar" aria-label="Transport">
      <div className="transport__controls">
        <button
          type="button"
          className="transport__btn"
          onClick={onToStart}
          aria-label="Go to start"
          title="Go to start"
        >
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
            <path
              fill="currentColor"
              d="M6 6h2v12H6V6zm3.5 6 8.5 6V6l-8.5 6z"
            />
          </svg>
        </button>
        <button
          type="button"
          className="transport__btn"
          onClick={onStop}
          aria-label="Stop"
          title="Stop"
        >
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
            <rect x="6" y="6" width="12" height="12" rx="1" fill="currentColor" />
          </svg>
        </button>
        {isPlaying ? (
          <button
            type="button"
            className="transport__btn transport__btn--primary"
            onClick={onPause}
            aria-label="Pause"
            title="Pause"
            disabled={recording}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path fill="currentColor" d="M7 6h3.5v12H7V6zm6.5 0H17v12h-3.5V6z" />
            </svg>
          </button>
        ) : (
          <button
            type="button"
            className="transport__btn transport__btn--primary"
            onClick={onPlay}
            aria-label="Play"
            title="Play"
            disabled={recording}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path fill="currentColor" d="M8 5.5v13l11-6.5-11-6.5z" />
            </svg>
          </button>
        )}
        <button
          type="button"
          className={`transport__btn transport__btn--rec${recording ? " is-active" : ""}`}
          onClick={onToggleRecord}
          aria-label={recording ? "Stop recording" : "Record"}
          title={
            recording
              ? "Stop recording"
              : canRecord
                ? "Record onto armed track(s)"
                : "Arm a track with R first"
          }
          disabled={!recording && !canRecord}
        >
          <span className="transport__rec-dot" aria-hidden="true" />
          Rec
        </button>
      </div>

      <div className="transport__time" aria-live="polite">
        <span className="transport__time-label">
          {recording ? "Recording" : "Position"}
        </span>
        <span className="transport__time-value">{formatTimecode(currentMs)}</span>
      </div>

      <div className="transport__zoom" role="group" aria-label="Horizontal zoom">
        <span className="transport__zoom-label">H-Zoom</span>
        <button
          type="button"
          className="transport__btn transport__btn--zoom"
          onClick={() => setZoom(horizontalZoom / 1.25)}
          aria-label="Zoom out"
          title="Zoom out"
          disabled={horizontalZoom <= MIN_ZOOM}
        >
          −
        </button>
        <input
          className="transport__zoom-slider"
          type="range"
          min={MIN_ZOOM}
          max={MAX_ZOOM}
          step={0.1}
          value={horizontalZoom}
          aria-label="Horizontal zoom"
          onChange={(event) => setZoom(Number(event.target.value))}
        />
        <button
          type="button"
          className="transport__btn transport__btn--zoom"
          onClick={() => setZoom(horizontalZoom * 1.25)}
          aria-label="Zoom in"
          title="Zoom in"
          disabled={horizontalZoom >= MAX_ZOOM}
        >
          +
        </button>
        <button
          type="button"
          className="transport__zoom-preset"
          onClick={() => setZoom(1)}
          title="Fit project"
        >
          Fit
        </button>
        <button
          type="button"
          className="transport__zoom-preset"
          onClick={() => zoomToVisible(60_000)}
          title="Show about 1 minute"
        >
          1m
        </button>
        <span className="transport__zoom-value" title="Approx. time in view">
          ~{Math.max(1, Math.round(visibleMs / 1000))}s
        </span>
      </div>
    </div>
  );
}
