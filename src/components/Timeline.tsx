import type { Clip, MediaItem, Track, TrackPatch } from "../types";
import { TrackLane } from "./TrackLane";

type TimelineProps = {
  tracks: Track[];
  clips: Clip[];
  mediaItems: MediaItem[];
  selectedTrackId: string | null;
  selectedClipId: string | null;
  playheadMs: number;
  projectLengthMs: number;
  tool: "select" | "razor";
  onSelectTrack: (id: string) => void;
  onClearClipSelection: () => void;
  onTrackChange: (id: string, patch: TrackPatch) => void;
  onSelectClip: (clipId: string) => void;
  onMoveClip: (clipId: string, startMs: number) => void;
  onRazorClip: (clipId: string, timeMs: number) => void;
  onFadeChange: (clipId: string, edge: "in" | "out", fadeMs: number) => void;
  onGainChange: (clipId: string, gainDb: number) => void;
  onDropMedia: (trackId: string, mediaId: string, startMs: number) => void;
  onAddTrack: () => void;
  onSeek: (ms: number) => void;
};

function rulerStepMs(projectLengthMs: number): number {
  if (projectLengthMs <= 20_000) return 2_000;
  if (projectLengthMs <= 60_000) return 5_000;
  if (projectLengthMs <= 5 * 60 * 1000) return 30_000;
  return 60_000;
}

function rulerLabels(projectLengthMs: number): string[] {
  const labels: string[] = [];
  const step = rulerStepMs(projectLengthMs);
  for (let t = 0; t <= projectLengthMs + 1; t += step) {
    const sec = Math.round(t / 1000);
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    labels.push(`${m}:${String(s).padStart(2, "0")}`);
  }
  return labels;
}

export function Timeline({
  tracks,
  clips,
  mediaItems,
  selectedTrackId,
  selectedClipId,
  playheadMs,
  projectLengthMs,
  tool,
  onSelectTrack,
  onClearClipSelection,
  onTrackChange,
  onSelectClip,
  onMoveClip,
  onRazorClip,
  onFadeChange,
  onGainChange,
  onDropMedia,
  onAddTrack,
  onSeek,
}: TimelineProps) {
  const playheadPercent = Math.min(
    100,
    Math.max(0, (playheadMs / projectLengthMs) * 100),
  );
  const anySolo = tracks.some((track) => track.solo);
  const mediaById = new Map(mediaItems.map((m) => [m.id, m]));
  const marks = rulerLabels(projectLengthMs);

  return (
    <section className="timeline" aria-label="Timeline">
      <div className="timeline__header">
        <h2 className="timeline__title">Timeline</h2>
        <p className="timeline__subtitle">
          {tracks.length} tracks · {clips.length} clips · capacity ~6
        </p>
      </div>

      <div className="timeline__scroll">
        <div
          className="timeline__ruler"
          aria-hidden="true"
          onClick={(event) => {
            const marksEl = (event.currentTarget as HTMLElement).querySelector(
              ".timeline__ruler-marks",
            ) as HTMLElement | null;
            if (!marksEl) return;
            const rect = marksEl.getBoundingClientRect();
            const ratio = Math.max(
              0,
              Math.min(1, (event.clientX - rect.left) / rect.width),
            );
            onSeek(ratio * projectLengthMs);
          }}
        >
          <span className="timeline__ruler-gutter" />
          <div
            className="timeline__ruler-marks"
            style={{
              gridTemplateColumns: `repeat(${marks.length}, minmax(0, 1fr))`,
            }}
          >
            {marks.map((label) => (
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
              clips={clips.filter((c) => c.trackId === track.id)}
              mediaById={mediaById}
              selected={track.id === selectedTrackId}
              selectedClipId={selectedClipId}
              dimmed={anySolo && !track.solo}
              projectLengthMs={projectLengthMs}
              tool={tool}
              onSelect={() => onSelectTrack(track.id)}
              onClearClipSelection={onClearClipSelection}
              onChange={(patch) => onTrackChange(track.id, patch)}
              onSelectClip={onSelectClip}
              onMoveClip={onMoveClip}
              onRazorClip={onRazorClip}
              onFadeChange={onFadeChange}
              onGainChange={onGainChange}
              onDropMedia={(mediaId, startMs) =>
                onDropMedia(track.id, mediaId, startMs)
              }
            />
          ))}
          {tracks.length < 6 ? (
            <button
              type="button"
              className="timeline__capacity"
              onClick={onAddTrack}
            >
              + Add track · {6 - tracks.length} slots left
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
}
