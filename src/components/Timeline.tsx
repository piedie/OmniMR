import { useEffect, useRef } from "react";
import type { Clip, MediaItem, Track, TrackPatch } from "../types";
import { TrackLane } from "./TrackLane";

type TimelineProps = {
  tracks: Track[];
  clips: Clip[];
  mediaItems: MediaItem[];
  selectedTrackId: string | null;
  selectedClipId: string | null;
  selectedMediaId: string | null;
  playheadMs: number;
  projectLengthMs: number;
  /** 1 = fit project in view; higher zooms in horizontally. */
  horizontalZoom: number;
  tool: "select" | "razor";
  recording: boolean;
  onSelectTrack: (id: string) => void;
  onClearClipSelection: () => void;
  onTrackChange: (id: string, patch: TrackPatch) => void;
  onSelectClip: (clipId: string) => void;
  onMoveClip: (clipId: string, startMs: number) => void;
  onRazorClip: (clipId: string, timeMs: number) => void;
  onFadeChange: (clipId: string, edge: "in" | "out", fadeMs: number) => void;
  onGainChange: (clipId: string, gainDb: number) => void;
  onDropMedia: (trackId: string, mediaId: string, startMs: number) => void;
  onDropFiles: (trackId: string, files: File[], startMs: number) => void;
  onPlaceSelectedMedia: (trackId: string, startMs: number) => void;
  onAddTrack: () => void;
  onSeek: (ms: number) => void;
  onHorizontalZoomChange: (zoom: number) => void;
};

function rulerStepMs(visibleMs: number): number {
  if (visibleMs <= 10_000) return 1_000;
  if (visibleMs <= 30_000) return 2_000;
  if (visibleMs <= 60_000) return 5_000;
  if (visibleMs <= 3 * 60 * 1000) return 15_000;
  if (visibleMs <= 10 * 60 * 1000) return 30_000;
  return 60_000;
}

function rulerLabels(projectLengthMs: number, visibleMs: number): string[] {
  const labels: string[] = [];
  const step = rulerStepMs(visibleMs);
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
  selectedMediaId,
  playheadMs,
  projectLengthMs,
  horizontalZoom,
  tool,
  recording,
  onSelectTrack,
  onClearClipSelection,
  onTrackChange,
  onSelectClip,
  onMoveClip,
  onRazorClip,
  onFadeChange,
  onGainChange,
  onDropMedia,
  onDropFiles,
  onPlaceSelectedMedia,
  onAddTrack,
  onSeek,
  onHorizontalZoomChange,
}: TimelineProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const zoomRef = useRef(horizontalZoom);
  const projectLenRef = useRef(projectLengthMs);
  const onZoomRef = useRef(onHorizontalZoomChange);
  zoomRef.current = horizontalZoom;
  projectLenRef.current = projectLengthMs;
  onZoomRef.current = onHorizontalZoomChange;

  const playheadPercent = Math.min(
    100,
    Math.max(0, (playheadMs / projectLengthMs) * 100),
  );
  const anySolo = tracks.some((track) => track.solo);
  const mediaById = new Map(mediaItems.map((m) => [m.id, m]));
  const visibleMs = projectLengthMs / Math.max(1, horizontalZoom);
  const marks = rulerLabels(projectLengthMs, visibleMs);
  const contentWidthPct = Math.max(100, horizontalZoom * 100);

  // Non-passive wheel listener so Ctrl/Alt+wheel can prevent browser zoom.
  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;

    const onWheel = (event: WheelEvent) => {
      if (!(event.ctrlKey || event.metaKey || event.altKey)) return;
      event.preventDefault();
      const direction = event.deltaY > 0 ? -1 : 1;
      const factor = direction > 0 ? 1.12 : 1 / 1.12;
      const current = zoomRef.current;
      const next = Math.min(64, Math.max(1, current * factor));
      if (Math.abs(next - current) < 0.001) return;

      const rect = scroller.getBoundingClientRect();
      const gutterVar = getComputedStyle(scroller).getPropertyValue("--gutter");
      const gutterPx = gutterVar.includes("rem")
        ? parseFloat(gutterVar) *
          parseFloat(getComputedStyle(document.documentElement).fontSize)
        : parseFloat(gutterVar) || 212;
      const laneLeft = rect.left + gutterPx;
      const laneWidth = Math.max(1, scroller.clientWidth - gutterPx);
      const pointerRatio = Math.max(
        0,
        Math.min(1, (event.clientX - laneLeft + scroller.scrollLeft) / (laneWidth * current)),
      );

      onZoomRef.current(next);
      requestAnimationFrame(() => {
        const newLaneContent = laneWidth * next;
        scroller.scrollLeft = Math.max(
          0,
          pointerRatio * newLaneContent - (event.clientX - laneLeft),
        );
      });
    };

    scroller.addEventListener("wheel", onWheel, { passive: false });
    return () => scroller.removeEventListener("wheel", onWheel);
  }, []);

  const playheadMsRef = useRef(playheadMs);
  playheadMsRef.current = playheadMs;

  // Keep playhead in view when zoom changes via buttons/slider (not every tick).
  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    if (horizontalZoom <= 1) {
      scroller.scrollLeft = 0;
      return;
    }
    const gutterVar = getComputedStyle(scroller).getPropertyValue("--gutter");
    const gutterPx = gutterVar.includes("rem")
      ? parseFloat(gutterVar) *
        parseFloat(getComputedStyle(document.documentElement).fontSize)
      : parseFloat(gutterVar) || 212;
    const laneWidth = Math.max(1, scroller.clientWidth - gutterPx);
    const contentLaneWidth = laneWidth * horizontalZoom;
    const playheadX =
      (playheadMsRef.current / Math.max(1, projectLenRef.current)) *
      contentLaneWidth;
    scroller.scrollLeft = Math.max(0, playheadX - laneWidth * 0.35);
  }, [horizontalZoom]);

  return (
    <section className="timeline" aria-label="Timeline">
      <div className="timeline__header">
        <h2 className="timeline__title">Timeline</h2>
        <p className="timeline__subtitle">
          {tracks.length} tracks · {clips.length} clips · zoom {horizontalZoom.toFixed(1)}×
          {visibleMs < projectLengthMs
            ? ` · ~${Math.round(visibleMs / 1000)}s in view`
            : " · fit"}
        </p>
      </div>

      <div className="timeline__scroll" ref={scrollRef}>
        <div
          className="timeline__content"
          style={{ width: `${contentWidthPct}%` }}
        >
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
              {marks.map((label, index) => (
                <span key={`${label}-${index}`} className="timeline__ruler-mark">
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
              selectedMediaId={selectedMediaId}
              dimmed={anySolo && !track.solo}
              projectLengthMs={projectLengthMs}
              tool={tool}
              recording={recording}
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
              onDropFiles={(files, startMs) =>
                onDropFiles(track.id, files, startMs)
              }
              onPlaceSelectedMedia={(startMs) =>
                onPlaceSelectedMedia(track.id, startMs)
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
      </div>
    </section>
  );
}
