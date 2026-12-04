import { clamp } from "./format";
import type { Clip, ClipPatch } from "../types";

let clipSeq = 0;

export function nextClipId(): string {
  clipSeq += 1;
  return `c${Date.now().toString(36)}_${clipSeq}`;
}

export function applyClipPatch(clip: Clip, patch: ClipPatch): Clip {
  const next = { ...clip, ...patch };
  next.durationMs = Math.max(10, next.durationMs);
  next.offsetMs = Math.max(0, next.offsetMs);
  next.startMs = Math.max(0, next.startMs);
  next.gainDb = clamp(next.gainDb, -24, 12);
  const maxFade = Math.max(0, next.durationMs / 2);
  next.fadeInMs = clamp(next.fadeInMs, 0, maxFade);
  next.fadeOutMs = clamp(next.fadeOutMs, 0, maxFade);
  return next;
}

/** Split clip at absolute timeline time. Returns [left, right] or null if invalid. */
export function splitClipAt(clip: Clip, timeMs: number): [Clip, Clip] | null {
  const local = timeMs - clip.startMs;
  if (local <= 20 || local >= clip.durationMs - 20) return null;

  const left: Clip = {
    ...clip,
    id: nextClipId(),
    durationMs: local,
    fadeOutMs: Math.min(clip.fadeOutMs, local / 2),
  };

  const right: Clip = {
    ...clip,
    id: nextClipId(),
    startMs: timeMs,
    offsetMs: clip.offsetMs + local,
    durationMs: clip.durationMs - local,
    fadeInMs: Math.min(clip.fadeInMs, (clip.durationMs - local) / 2),
  };

  return [left, right];
}

export function splitClipsAtPlayhead(
  clips: Clip[],
  selectedClipId: string | null,
  playheadMs: number,
  trackId?: string | null,
): Clip[] {
  const targetIds = new Set<string>();
  if (selectedClipId) {
    targetIds.add(selectedClipId);
  } else {
    for (const clip of clips) {
      if (trackId && clip.trackId !== trackId) continue;
      if (playheadMs > clip.startMs && playheadMs < clip.startMs + clip.durationMs) {
        targetIds.add(clip.id);
      }
    }
  }

  if (targetIds.size === 0) return clips;

  const result: Clip[] = [];
  for (const clip of clips) {
    if (!targetIds.has(clip.id)) {
      result.push(clip);
      continue;
    }
    const parts = splitClipAt(clip, playheadMs);
    if (!parts) {
      result.push(clip);
    } else {
      result.push(parts[0], parts[1]);
    }
  }
  return result;
}

export function deleteClips(
  clips: Clip[],
  ids: Set<string> | string[],
): Clip[] {
  const remove = ids instanceof Set ? ids : new Set(ids);
  return clips.filter((c) => !remove.has(c.id));
}

/** Move clip; optionally clamp against negative start. */
export function moveClip(
  clip: Clip,
  startMs: number,
  trackId?: string,
): Clip {
  return applyClipPatch(clip, {
    startMs: Math.max(0, startMs),
    ...(trackId ? { trackId } : {}),
  });
}

/**
 * When two clips on the same track overlap or abut, auto-derive crossfade
 * from the overlap / adjacency window so edge fades hear through.
 */
export function crossfadeMsBetween(a: Clip, b: Clip): number {
  const aEnd = a.startMs + a.durationMs;
  const bEnd = b.startMs + b.durationMs;
  const earlier = a.startMs <= b.startMs ? a : b;
  const later = earlier === a ? b : a;
  const earlierEnd = earlier.startMs + earlier.durationMs;
  const overlap = earlierEnd - later.startMs;
  if (overlap > 0) {
    return Math.min(overlap, earlier.fadeOutMs || overlap, later.fadeInMs || overlap);
  }
  // Adjacent within 5ms → use min of opposing fades
  if (Math.abs(overlap) <= 5) {
    return Math.min(earlier.fadeOutMs, later.fadeInMs);
  }
  void aEnd;
  void bEnd;
  return 0;
}

export function clipsOnTrackSorted(clips: Clip[], trackId: string): Clip[] {
  return clips
    .filter((c) => c.trackId === trackId)
    .sort((a, b) => a.startMs - b.startMs || a.id.localeCompare(b.id));
}
