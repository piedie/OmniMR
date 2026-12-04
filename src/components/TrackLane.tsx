import { useEffect, useState, type DragEvent as ReactDragEvent, type PointerEvent as ReactPointerEvent, type SyntheticEvent } from "react";
import { hasFileDrag, isMediaDrag, readMediaDragId } from "../audio/dragMime";
import { subscribeMediaPointerDrag } from "../audio/mediaPlacement";
import type { Clip, MediaItem, Track, TrackPatch } from "../types";
import { ClipView } from "./ClipView";

type TrackLaneProps = {
  track: Track;
  clips: Clip[];
  mediaById: Map<string, MediaItem>;
  selected: boolean;
  selectedClipId: string | null;
  selectedMediaId: string | null;
  dimmed: boolean;
  projectLengthMs: number;
  tool: "select" | "razor";
  recording: boolean;
  onSelect: () => void;
  onClearClipSelection: () => void;
  onChange: (patch: TrackPatch) => void;
  onSelectClip: (clipId: string) => void;
  onMoveClip: (clipId: string, startMs: number) => void;
  onRazorClip: (clipId: string, timeMs: number) => void;
  onFadeChange: (clipId: string, edge: "in" | "out", fadeMs: number) => void;
  onGainChange: (clipId: string, gainDb: number) => void;
  onDropMedia: (mediaId: string, startMs: number) => void;
  onDropFiles: (files: File[], startMs: number) => void;
  onPlaceSelectedMedia: (startMs: number) => void;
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

function dropStartMs(
  event: ReactDragEvent,
  projectLengthMs: number,
): number {
  const canvas = event.currentTarget as HTMLElement;
  const rect = canvas.getBoundingClientRect();
  const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
  return ratio * projectLengthMs;
}

export function TrackLane({
  track,
  clips,
  mediaById,
  selected,
  selectedClipId,
  selectedMediaId,
  dimmed,
  projectLengthMs,
  tool,
  recording,
  onSelect,
  onClearClipSelection,
  onChange,
  onSelectClip,
  onMoveClip,
  onRazorClip,
  onFadeChange,
  onGainChange,
  onDropMedia,
  onDropFiles,
  onPlaceSelectedMedia,
}: TrackLaneProps) {
  const [mediaDragging, setMediaDragging] = useState(false);

  useEffect(() => subscribeMediaPointerDrag((drag) => setMediaDragging(Boolean(drag))), []);

  const stop = (event: SyntheticEvent) => {
    event.stopPropagation();
  };

  const onDragOver = (event: ReactDragEvent) => {
    if (isMediaDrag(event.dataTransfer.types) || hasFileDrag(event.dataTransfer.types)) {
      event.preventDefault();
      event.dataTransfer.dropEffect = "copy";
    }
  };

  const onDrop = (event: ReactDragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    const startMs = dropStartMs(event, projectLengthMs);

    if (hasFileDrag(event.dataTransfer.types) && event.dataTransfer.files?.length) {
      onDropFiles(Array.from(event.dataTransfer.files), startMs);
      return;
    }

    const mediaId = readMediaDragId(event.dataTransfer);
    if (mediaId) {
      onDropMedia(mediaId, startMs);
    }
  };

  const onCanvasPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest(".clip")) return;
    onSelect();

    // Click-to-place: selected bin item + empty canvas click.
    if (selectedMediaId && event.detail >= 1 && !event.shiftKey) {
      const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
      const ratio = Math.max(
        0,
        Math.min(1, (event.clientX - rect.left) / rect.width),
      );
      onPlaceSelectedMedia(ratio * projectLengthMs);
      return;
    }

    onClearClipSelection();
  };

  return (
    <div
      className={`track-lane${selected ? " track-lane--selected" : ""}${dimmed ? " track-lane--dimmed" : ""}${track.muted ? " track-lane--muted" : ""}${track.recordArmed ? " track-lane--armed" : ""}${recording && track.recordArmed ? " track-lane--recording" : ""}`}
      style={{ ["--track-color" as string]: track.color }}
      data-track-id={track.id}
      role="listitem"
      aria-label={`${track.name}, ${track.channelMode}`}
      aria-selected={selected}
    >
      <div
        className="track-lane__header"
        onClick={() => {
          onSelect();
          onClearClipSelection();
        }}
      >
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
            title="Record arm — then press Rec in transport"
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

      <div
        className={`track-lane__canvas${mediaDragging || selectedMediaId ? " track-lane__canvas--drop-target" : ""}`}
        onDragOver={onDragOver}
        onDrop={onDrop}
        onPointerDown={onCanvasPointerDown}
      >
        <div className="track-lane__grid" aria-hidden="true" />
        {clips.length === 0 ? (
          <div className="track-lane__empty">
            {selectedMediaId
              ? "Click here to place selected media"
              : "Drag from Media, click to place, or drop files"}
          </div>
        ) : (
          clips.map((clip) => (
            <ClipView
              key={clip.id}
              clip={clip}
              media={mediaById.get(clip.mediaId)}
              selected={clip.id === selectedClipId}
              projectLengthMs={projectLengthMs}
              tool={tool}
              onSelect={onSelectClip}
              onMove={onMoveClip}
              onRazor={onRazorClip}
              onFadeChange={onFadeChange}
              onGainChange={onGainChange}
            />
          ))
        )}
      </div>
    </div>
  );
}
