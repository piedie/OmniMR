/**
 * Pointer-based media placement for Tauri/WKWebView.
 * HTML5 DnD between DOM nodes is unreliable on Mac WebKit — this module
 * owns the active "dragging from bin" media id instead.
 */

export type MediaPointerDrag = {
  mediaId: string;
  name: string;
};

type Listener = (drag: MediaPointerDrag | null) => void;

let active: MediaPointerDrag | null = null;
const listeners = new Set<Listener>();

export function getMediaPointerDrag(): MediaPointerDrag | null {
  return active;
}

export function setMediaPointerDrag(next: MediaPointerDrag | null): void {
  active = next;
  document.body.classList.toggle("is-media-dragging", Boolean(next));
  for (const listener of listeners) listener(active);
}

export function subscribeMediaPointerDrag(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Resolve a track-lane canvas under the pointer and the timeline start ms. */
export function hitTestTrackCanvas(
  clientX: number,
  clientY: number,
  projectLengthMs: number,
): { trackId: string; startMs: number } | null {
  const el = document.elementFromPoint(clientX, clientY);
  if (!el) return null;
  const canvas = el.closest(".track-lane__canvas") as HTMLElement | null;
  if (!canvas) return null;
  const lane = canvas.closest(".track-lane") as HTMLElement | null;
  const trackId = lane?.dataset.trackId;
  if (!trackId) return null;
  const rect = canvas.getBoundingClientRect();
  const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  return { trackId, startMs: ratio * projectLengthMs };
}
