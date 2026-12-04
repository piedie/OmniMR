import type { TransportState } from "../types";
import { VuMeter } from "./VuMeter";

type TransportBarProps = {
  state: TransportState;
  currentMs: number;
  vuLeft: number;
  vuRight: number;
  onPlay: () => void;
  onPause: () => void;
  onStop: () => void;
  onToStart: () => void;
};

/** MM:SS.cc with hundredths of a second. */
export function formatTimecode(ms: number): string {
  const clamped = Math.max(0, ms);
  const totalHundredths = Math.floor(clamped / 10);
  const hundredths = totalHundredths % 100;
  const totalSeconds = Math.floor(totalHundredths / 100);
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60) % 60;
  const hours = Math.floor(totalSeconds / 3600);
  const body = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${String(hundredths).padStart(2, "0")}`;
  return hours > 0 ? `${String(hours).padStart(2, "0")}:${body}` : body;
}

export function TransportBar({
  state,
  currentMs,
  vuLeft,
  vuRight,
  onPlay,
  onPause,
  onStop,
  onToStart,
}: TransportBarProps) {
  const isPlaying = state === "playing";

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
          >
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path fill="currentColor" d="M8 5.5v13l11-6.5-11-6.5z" />
            </svg>
          </button>
        )}
      </div>

      <div className="transport__time" aria-live="polite">
        <span className="transport__time-label">Position</span>
        <span className="transport__time-value">{formatTimecode(currentMs)}</span>
      </div>

      <VuMeter left={vuLeft} right={vuRight} label="Master" />
    </div>
  );
}
