import type { Track, TrackPatch } from "../types";
import { TrackLane } from "./TrackLane";

type TimelineProps = {
  tracks: Track[];
  selectedTrackId: string | null;
  playheadRatio: number;
  onSelectTrack: (id: string) => void;
  onTrackChange: (id: string, patch: TrackPatch) => void;
};

const RULER_MARKS = [
  "0:00",
  "0:30",
  "1:00",
  "1:30",
  "2:00",
  "2:30",
  "3:00",
  "3:30",
  "4:00",
  "4:30",
  "5:00",
];

export function Timeline({
  tracks,
  selectedTrackId,
  playheadRatio,
  onSelectTrack,
  onTrackChange,
}: TimelineProps) {
  const playheadPercent = Math.min(100, Math.max(0, playheadRatio * 100));
  const anySolo = tracks.some((track) => track.solo);

  return (
    <section className="timeline" aria-label="Timeline">
      <div className="timeline__header">
        <h2 className="timeline__title">Timeline</h2>
        <p className="timeline__subtitle">
          {tracks.length} tracks · capacity ~6 · mono/stereo
        </p>
      </div>

      <div className="timeline__scroll">
        <div className="timeline__ruler" aria-hidden="true">
          <span className="timeline__ruler-gutter" />
          <div className="timeline__ruler-marks">
            {RULER_MARKS.map((label) => (
              <span key={label} className="timeline__ruler-mark">
                {label}
              </span>
            ))}
          </div>
        </div>

        <div className="timeline__lanes" role="list">
          <div
            className="timeline__playhead"
            style={{
              left: `calc(var(--gutter) + (100% - var(--gutter)) * ${playheadPercent / 100})`,
            }}
            aria-hidden="true"
          />
          {tracks.map((track) => (
            <TrackLane
              key={track.id}
              track={track}
              selected={track.id === selectedTrackId}
              dimmed={anySolo && !track.solo}
              onSelect={() => onSelectTrack(track.id)}
              onChange={(patch) => onTrackChange(track.id, patch)}
            />
          ))}
          {tracks.length < 6 ? (
            <div className="timeline__capacity" aria-hidden="true">
              <span>+ Add track · {6 - tracks.length} slots left</span>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
