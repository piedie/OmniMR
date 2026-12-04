import type { MediaItem } from "../types";

type MediaBinProps = {
  items: MediaItem[];
};

export function MediaBin({ items }: MediaBinProps) {
  const isEmpty = items.length === 0;

  return (
    <aside className="media-bin" aria-label="Media browser">
      <header className="media-bin__header">
        <h2 className="media-bin__title">Media</h2>
        <p className="media-bin__subtitle">Project bin</p>
      </header>

      <div className="media-bin__actions">
        <button type="button" className="media-bin__action" disabled title="Coming soon">
          Import
        </button>
        <button type="button" className="media-bin__action" disabled title="Coming soon">
          Folder
        </button>
      </div>

      {!isEmpty ? (
        <ul className="media-bin__list" role="list">
          {items.map((item) => (
            <li key={item.id} className="media-bin__item" title={item.name}>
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
          {isEmpty ? "No media yet" : "Drop / import more"}
        </p>
        <p className="media-bin__empty-copy">
          {isEmpty
            ? "Imported audio will appear here for drag onto the timeline."
            : "Future import target — files land in this bin before timeline placement."}
        </p>
      </div>

      <p className="media-bin__footnote">
        Placeholder browser — import wiring comes later.
      </p>
    </aside>
  );
}
