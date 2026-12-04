import { useMemo, useRef, type PointerEvent as ReactPointerEvent } from "react";
import { slicePeaks } from "../audio/waveform";
import type { Clip, MediaItem } from "../types";

type ClipViewProps = {
  clip: Clip;
  media: MediaItem | undefined;
  selected: boolean;
  projectLengthMs: number;
  tool: "select" | "razor";
  onSelect: (clipId: string) => void;
  onMove: (clipId: string, startMs: number) => void;
  onRazor: (clipId: string, timeMs: number) => void;
  onFadeChange: (clipId: string, edge: "in" | "out", fadeMs: number) => void;
  onGainChange: (clipId: string, gainDb: number) => void;
};

export function ClipView({
  clip,
  media,
  selected,
  projectLengthMs,
  tool,
  onSelect,
  onMove,
  onRazor,
  onFadeChange,
  onGainChange,
}: ClipViewProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    kind: "move" | "fade-in" | "fade-out" | "gain";
    originX: number;
    originY: number;
    originStart: number;
    originFade: number;
    originGain: number;
  } | null>(null);

  const leftPct = (clip.startMs / projectLengthMs) * 100;
  const widthPct = (clip.durationMs / projectLengthMs) * 100;
  const fadeInPct =
    clip.durationMs > 0 ? (clip.fadeInMs / clip.durationMs) * 100 : 0;
  const fadeOutPct =
    clip.durationMs > 0 ? (clip.fadeOutMs / clip.durationMs) * 100 : 0;

  const peaks = useMemo(() => {
    if (!media) return [];
    return slicePeaks(
      media.peaks,
      media.durationMs,
      clip.offsetMs,
      clip.durationMs,
    );
  }, [media, clip.offsetMs, clip.durationMs]);

  const gainY = 50 - (clip.gainDb / 24) * 40;

  const pxToMs = (dx: number) => {
    const parent = rootRef.current?.parentElement;
    if (!parent) return 0;
    return (dx / parent.clientWidth) * projectLengthMs;
  };

  const onPointerDownMove = (event: ReactPointerEvent) => {
    if (tool === "razor") {
      event.stopPropagation();
      const rect = rootRef.current?.getBoundingClientRect();
      if (!rect) return;
      const ratio = (event.clientX - rect.left) / rect.width;
      onRazor(clip.id, clip.startMs + ratio * clip.durationMs);
      return;
    }
    event.stopPropagation();
    onSelect(clip.id);
    dragRef.current = {
      kind: "move",
      originX: event.clientX,
      originY: event.clientY,
      originStart: clip.startMs,
      originFade: 0,
      originGain: clip.gainDb,
    };
    (event.target as HTMLElement).setPointerCapture(event.pointerId);
  };

  const onPointerDownFade =
    (edge: "in" | "out") => (event: ReactPointerEvent) => {
      if (tool === "razor") return;
      event.stopPropagation();
      onSelect(clip.id);
      dragRef.current = {
        kind: edge === "in" ? "fade-in" : "fade-out",
        originX: event.clientX,
        originY: event.clientY,
        originStart: clip.startMs,
        originFade: edge === "in" ? clip.fadeInMs : clip.fadeOutMs,
        originGain: clip.gainDb,
      };
      (event.target as HTMLElement).setPointerCapture(event.pointerId);
    };

  const onPointerDownGain = (event: ReactPointerEvent) => {
    if (tool === "razor") return;
    event.stopPropagation();
    onSelect(clip.id);
    dragRef.current = {
      kind: "gain",
      originX: event.clientX,
      originY: event.clientY,
      originStart: clip.startMs,
      originFade: 0,
      originGain: clip.gainDb,
    };
    (event.target as HTMLElement).setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: ReactPointerEvent) => {
    const drag = dragRef.current;
    if (!drag) return;
    if (drag.kind === "move") {
      const delta = pxToMs(event.clientX - drag.originX);
      onMove(clip.id, Math.max(0, drag.originStart + delta));
    } else if (drag.kind === "fade-in") {
      const delta = pxToMs(event.clientX - drag.originX);
      onFadeChange(clip.id, "in", Math.max(0, drag.originFade + delta));
    } else if (drag.kind === "fade-out") {
      const delta = pxToMs(drag.originX - event.clientX);
      onFadeChange(clip.id, "out", Math.max(0, drag.originFade + delta));
    } else if (drag.kind === "gain") {
      const dy = event.clientY - drag.originY;
      onGainChange(clip.id, drag.originGain - dy * 0.08);
    }
  };

  const onPointerUp = () => {
    dragRef.current = null;
  };

  const waveformPath = useMemo(() => {
    if (peaks.length === 0) return "";
    const mid = 50;
    const pts: string[] = [];
    for (let i = 0; i < peaks.length; i += 1) {
      const x = (i / (peaks.length - 1 || 1)) * 100;
      const h = peaks[i]! * 42;
      pts.push(`${x},${mid - h}`);
    }
    for (let i = peaks.length - 1; i >= 0; i -= 1) {
      const x = (i / (peaks.length - 1 || 1)) * 100;
      const h = peaks[i]! * 42;
      pts.push(`${x},${mid + h}`);
    }
    return `M ${pts.join(" L ")} Z`;
  }, [peaks]);

  return (
    <div
      ref={rootRef}
      className={`clip${selected ? " clip--selected" : ""}${tool === "razor" ? " clip--razor" : ""}`}
      style={{
        left: `${leftPct}%`,
        width: `${Math.max(0.35, widthPct)}%`,
      }}
      onPointerDown={onPointerDownMove}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onClick={(event) => event.stopPropagation()}
      role="button"
      tabIndex={0}
      aria-label={`${clip.name} clip`}
      aria-pressed={selected}
    >
      <svg className="clip__wave" viewBox="0 0 100 100" preserveAspectRatio="none">
        {waveformPath ? (
          <path d={waveformPath} className="clip__wave-path" />
        ) : null}
        {fadeInPct > 0 ? (
          <polygon
            className="clip__fade-poly"
            points={`0,0 ${fadeInPct},0 0,100`}
          />
        ) : null}
        {fadeOutPct > 0 ? (
          <polygon
            className="clip__fade-poly"
            points={`${100 - fadeOutPct},0 100,0 100,100`}
          />
        ) : null}
      </svg>

      <div className="clip__label">{clip.name}</div>

      <div
        className="clip__gain-line"
        style={{ top: `${gainY}%` }}
        onPointerDown={onPointerDownGain}
        title={`Gain ${clip.gainDb.toFixed(1)} dB`}
      />

      <button
        type="button"
        className="clip__fade-handle clip__fade-handle--in"
        style={{ left: `${fadeInPct}%` }}
        aria-label="Fade in"
        onPointerDown={onPointerDownFade("in")}
      />
      <button
        type="button"
        className="clip__fade-handle clip__fade-handle--out"
        style={{ right: `${fadeOutPct}%` }}
        aria-label="Fade out"
        onPointerDown={onPointerDownFade("out")}
      />
    </div>
  );
}
