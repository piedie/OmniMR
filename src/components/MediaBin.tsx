import { useEffect, useRef, useState, type DragEvent as ReactDragEvent, type PointerEvent as ReactPointerEvent } from "react";
import {
  hitTestTrackCanvas,
  setMediaPointerDrag,
} from "../audio/mediaPlacement";
import type { MediaItem } from "../types";

type MediaBinProps = {
  items: MediaItem[];
  selectedMediaId: string | null;
  importing: boolean;
  projectLengthMs: number;
  canPlace: boolean;
  onImportFiles: (files: FileList | File[]) => void;
  onImportClick: () => void;
  onSelectMedia: (id: string) => void;
  onPlaceMedia: (mediaId: string, trackId: string, startMs: number) => void;
  onPlaceAtPlayhead: (mediaId: string) => void;
};

export function MediaBin({
  items,
  selectedMediaId,
  importing,
  projectLengthMs,
  canPlace,
  onImportFiles,
  onImportClick,
  onSelectMedia,
  onPlaceMedia,
  onPlaceAtPlayhead,
}: MediaBinProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const ghostRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    mediaId: string;
    name: string;
    originX: number;
    originY: number;
    dragging: boolean;
  } | null>(null);
  const [placeHint, setPlaceHint] = useState(false);
  const isEmpty = items.length === 0;

  useEffect(() => {
    setPlaceHint(Boolean(selectedMediaId));
  }, [selectedMediaId]);

  useEffect(() => {
    return () => {
      setMediaPointerDrag(null);
      ghostRef.current?.remove();
      ghostRef.current = null;
    };
  }, []);

  const onFiles = (files: FileList | null) => {
    if (files && files.length > 0) onImportFiles(Array.from(files));
  };

  const acceptDrop = (event: ReactDragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = "copy";
  };

  const handleFileDrop = (event: ReactDragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer.files?.length) {
      onImportFiles(Array.from(event.dataTransfer.files));
    }
  };

  const ensureGhost = (name: string) => {
    if (ghostRef.current) return ghostRef.current;
    const ghost = document.createElement("div");
    ghost.className = "media-drag-ghost";
    ghost.textContent = name;
    document.body.appendChild(ghost);
    ghostRef.current = ghost;
    return ghost;
  };

  const clearGhost = () => {
    ghostRef.current?.remove();
    ghostRef.current = null;
  };

  const onItemPointerDown =
    (item: MediaItem) => (event: ReactPointerEvent<HTMLLIElement>) => {
      if (event.button !== 0) return;
      onSelectMedia(item.id);
      dragRef.current = {
        mediaId: item.id,
        name: item.name,
        originX: event.clientX,
        originY: event.clientY,
        dragging: false,
      };
      event.currentTarget.setPointerCapture(event.pointerId);
    };

  const onItemPointerMove = (event: ReactPointerEvent<HTMLLIElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = event.clientX - drag.originX;
    const dy = event.clientY - drag.originY;
    if (!drag.dragging && dx * dx + dy * dy > 36) {
      drag.dragging = true;
      setMediaPointerDrag({ mediaId: drag.mediaId, name: drag.name });
      ensureGhost(drag.name);
    }
    if (drag.dragging && ghostRef.current) {
      ghostRef.current.style.transform = `translate(${event.clientX + 12}px, ${event.clientY + 12}px)`;
    }
  };

  const finishPointerDrag = (event: ReactPointerEvent<HTMLLIElement>) => {
    const drag = dragRef.current;
    dragRef.current = null;
    clearGhost();
    setMediaPointerDrag(null);
    if (!drag?.dragging) return;

    const hit = hitTestTrackCanvas(
      event.clientX,
      event.clientY,
      projectLengthMs,
    );
    if (hit) {
      onPlaceMedia(drag.mediaId, hit.trackId, hit.startMs);
    }
  };

  return (
    <aside
      className="media-bin"
      aria-label="Media browser"
      onDragOver={acceptDrop}
      onDrop={handleFileDrop}
    >
      <header className="media-bin__header">
        <h2 className="media-bin__title">Media</h2>
        <p className="media-bin__subtitle">Project bin</p>
      </header>

      <div className="media-bin__actions">
        <button
          type="button"
          className="media-bin__action"
          onClick={onImportClick}
          disabled={importing}
          title="Import WAV / AIFF / MP3 / M4A"
        >
          {importing ? "Importing…" : "Import"}
        </button>
        <button
          type="button"
          className="media-bin__action"
          onClick={() => inputRef.current?.click()}
          disabled={importing}
          title="Choose audio files (browser picker)"
        >
          Files
        </button>
        <button
          type="button"
          className="media-bin__action media-bin__action--place"
          disabled={!canPlace || !selectedMediaId}
          title="Place selected media at the playhead on the selected track"
          onClick={() => {
            if (selectedMediaId) onPlaceAtPlayhead(selectedMediaId);
          }}
        >
          Place
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="audio/*,.wav,.aiff,.aif,.mp3,.m4a,.aac,.ogg,.flac,audio/mpeg"
          multiple
          hidden
          onChange={(event) => {
            onFiles(event.target.files);
            event.target.value = "";
          }}
        />
      </div>

      {!isEmpty ? (
        <ul className="media-bin__list" role="list">
          {items.map((item) => (
            <li
              key={item.id}
              className={`media-bin__item${selectedMediaId === item.id ? " media-bin__item--selected" : ""}`}
              title={`${item.name} — drag to a track, double-click, or Place`}
              onPointerDown={onItemPointerDown(item)}
              onPointerMove={onItemPointerMove}
              onPointerUp={finishPointerDrag}
              onPointerCancel={() => {
                dragRef.current = null;
                clearGhost();
                setMediaPointerDrag(null);
              }}
              onDoubleClick={() => onPlaceAtPlayhead(item.id)}
              onClick={() => onSelectMedia(item.id)}
            >
              <span className="media-bin__item-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="16" height="16">
                  <path
                    fill="currentColor"
                    d="M5 19V5h2v11.2L18 5.5V19h-2V8.8L5 19z"
                  />
                </svg>
              </span>
              <span className="media-bin__item-meta">
                <span className="media-bin__item-name">{item.name}</span>
                <span className="media-bin__item-detail">
                  {item.durationLabel} · {item.channels}
                </span>
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="media-bin__empty" role="status">
        <p className="media-bin__empty-title">
          {isEmpty ? "No media yet" : placeHint ? "Ready to place" : "Drop / import more"}
        </p>
        <p className="media-bin__empty-copy">
          {isEmpty
            ? "Import audio, then drag onto a lane, double-click, or press Place."
            : "Drag onto a track lane (pointer drag), double-click, or Place at playhead. Finder drops on lanes also work."}
        </p>
      </div>

      <p className="media-bin__footnote">
        Tip: on Mac, use drag / double-click / Place — not only HTML5 DnD.
      </p>
    </aside>
  );
}
