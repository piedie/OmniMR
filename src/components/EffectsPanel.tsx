import type { Track } from "../types";

type EffectsPanelProps = {
  track: Track | null;
};

const PLACEHOLDER_FX = [
  { id: "eq", label: "EQ", detail: "Tone shaping" },
  { id: "comp", label: "Compression", detail: "Dynamics" },
  { id: "deesser", label: "De-esser", detail: "Sibilance" },
] as const;

export function EffectsPanel({ track }: EffectsPanelProps) {
  return (
    <aside className="effects-panel" aria-label="Track effects">
      <header className="effects-panel__header">
        <h2 className="effects-panel__title">Effects</h2>
        <p className="effects-panel__subtitle">
          {track
            ? `${track.name} · ${track.channelMode}`
            : "Select a track"}
        </p>
      </header>

      <ul className="effects-panel__list">
        {PLACEHOLDER_FX.map((fx) => (
          <li key={fx.id} className="effects-panel__item">
            <div className="effects-panel__item-top">
              <span className="effects-panel__item-label">{fx.label}</span>
              <span className="effects-panel__badge">Soon</span>
            </div>
            <p className="effects-panel__item-detail">{fx.detail}</p>
            <div className="effects-panel__skeleton" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
          </li>
        ))}
      </ul>

      <p className="effects-panel__footnote">
        Per-track FX panel placeholder — wiring comes with the audio engine.
      </p>
    </aside>
  );
}
