import { useRef } from "react";
import type { MediaItem } from "../types";

type MediaBinProps = {
  items: MediaItem[];
  selectedMediaId: string | null;
  importing: boolean;
  onImportFiles: (files: FileList | File[]) => void;
  onSelectMedia: (id: string) => void;
};

export function MediaBin({
  items,
  selectedMediaId,
  importing,
  onImportFiles,
  onSelectMedia,
}: MediaBinProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const isEmpty = items.length === 0;

  const openPicker = () => inputRef.current?.click();

  const onFiles = (files: FileList | null) => {
    // Copy immediately — clearing the input empties a live FileList.
    if (files && files.length > 0) onImportFiles(Array.from(files));
  };

  return (
    <aside className="media-bin" aria-label="Media browser">
      <header className="media-bin__header">
        <h2 className="media-bin__title">Media</h2>
        <p className="media-bin__subtitle">Project bin</p>
      </header>

      <div className="media-bin__actions">
        <button
          type="button"
          className="media-bin__action"
          onClick={openPicker}
          disabled={importing}
          title="Import WAV / AIFF / MP3 / M4A"
        >
          {importing ? "Importing…" : "Import"}
        </button>
        <button
          type="button"
          className="media-bin__action"
          onClick={openPicker}
          disabled={importing}
          title="Choose audio files"
        >
          Files
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="audio/*,.wav,.aiff,.aif,.mp3,.m4a,.aac,.ogg,.flac"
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
              title={`${item.name} — drag onto a track`}
              draggable
              onDragStart={(event) => {
                event.dataTransfer.setData(
                  "application/x-omnimr-media",
                  item.id,
                );
                event.dataTransfer.effectAllowed = "copy";
              }}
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

      <div
        className="media-bin__empty"
        role="status"
        onDragOver={(event) => {
          event.preventDefault();
          event.dataTransfer.dropEffect = "copy";
        }}
        onDrop={(event) => {
          event.preventDefault();
          if (event.dataTransfer.files?.length) {
            onImportFiles(Array.from(event.dataTransfer.files));
          }
        }}
      >
        <p className="media-bin__empty-title">
          {isEmpty ? "No media yet" : "Drop / import more"}
        </p>
        <p className="media-bin__empty-copy">
          {isEmpty
            ? "Import WAV, AIFF, MP3, or M4A, then drag onto a track."
            : "Drop more files here, or drag clips from the list onto the timeline."}
        </p>
      </div>

      <p className="media-bin__footnote">
        Formats: WAV / AIFF / MP3 / M4A (as the host decoder supports).
      </p>
    </aside>
  );
}
