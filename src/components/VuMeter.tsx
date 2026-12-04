type VuMeterProps = {
  left: number;
  right: number;
  label?: string;
};

const SEGMENTS = 18;

function levelToActive(level: number): number {
  return Math.round(Math.min(1, Math.max(0, level)) * SEGMENTS);
}

function segmentClass(index: number, active: number): string {
  if (index >= active) return "vu__seg";
  const ratio = (index + 1) / SEGMENTS;
  if (ratio > 0.88) return "vu__seg vu__seg--peak";
  if (ratio > 0.7) return "vu__seg vu__seg--warn";
  return "vu__seg vu__seg--ok";
}

function Channel({ name, level }: { name: string; level: number }) {
  const active = levelToActive(level);
  return (
    <div className="vu__channel" aria-label={`${name} level`}>
      <span className="vu__channel-label">{name}</span>
      <div className="vu__segments" aria-hidden="true">
        {Array.from({ length: SEGMENTS }, (_, i) => (
          <span key={i} className={segmentClass(i, active)} />
        ))}
      </div>
    </div>
  );
}

export function VuMeter({ left, right, label = "Master" }: VuMeterProps) {
  return (
    <div className="vu" role="meter" aria-label={`${label} VU meter`} aria-valuemin={0} aria-valuemax={100}>
      <span className="vu__title">{label}</span>
      <div className="vu__stack">
        <Channel name="L" level={left} />
        <Channel name="R" level={right} />
      </div>
    </div>
  );
}
