/** Custom type (Chromium) — WKWebView/Safari often strips this on drop. */
export const MEDIA_DRAG_TYPE = "application/x-omnimr-media";

/** Plain-text fallback that Mac/Tauri WKWebView reliably preserves. */
export const MEDIA_DRAG_TEXT_PREFIX = "omnimr-media:";

export function setMediaDragData(
  dataTransfer: DataTransfer,
  mediaId: string,
): void {
  dataTransfer.effectAllowed = "copy";
  dataTransfer.setData(MEDIA_DRAG_TYPE, mediaId);
  dataTransfer.setData("text/plain", `${MEDIA_DRAG_TEXT_PREFIX}${mediaId}`);
}

export function readMediaDragId(dataTransfer: DataTransfer): string | null {
  const custom = dataTransfer.getData(MEDIA_DRAG_TYPE);
  if (custom) return custom;
  const plain = dataTransfer.getData("text/plain");
  if (plain?.startsWith(MEDIA_DRAG_TEXT_PREFIX)) {
    return plain.slice(MEDIA_DRAG_TEXT_PREFIX.length);
  }
  return null;
}

export function isMediaDrag(types: readonly string[] | DOMStringList): boolean {
  const list = Array.from(types as ArrayLike<string>);
  return (
    list.includes(MEDIA_DRAG_TYPE) ||
    list.includes("text/plain") ||
    list.includes("Files")
  );
}

export function hasFileDrag(types: readonly string[] | DOMStringList): boolean {
  return Array.from(types as ArrayLike<string>).includes("Files");
}
