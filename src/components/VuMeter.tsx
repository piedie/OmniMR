import { useEffect, useRef, useState } from "react";

type VuMeterProps = {
  left: number;
  right: number;
  label?: string;
};

/** Audition-style scale: −57 … 0 in 3 dB steps. */
const DB_MIN = -57;
const DB_MAX = 0;
const DB_STEP = 3;
const PEAK_HOLD_MS = 1200;
const PEAK_FALL_DB_PER_SEC = 14;

const SCALE_MARKS: number[] = [];
for (let db = DB_MAX; db >= DB_MIN; db -= DB_STEP) {
  SCALE_MARKS.push(db);
}

/** Map linear 0–1 mock level to dBFS for meter fill. */
function levelToDb(level: number): number {
  const clamped = Math.min(1, Math.max(0, level));
  if (clamped <= 0.0001) return DB_MIN;
  const db = 20 * Math.log10(clamped);
  return Math.max(DB_MIN, Math.min(DB_MAX, db));
}

function dbToRatio(db: number): number {
  return (db - DB_MIN) / (DB_MAX - DB_MIN);
}

function ChannelBar({ name, level }: { name: string; level: number }) {
  const levelDb = levelToDb(level);
  const levelDbRef = useRef(levelDb);
  const [peakDb, setPeakDb] = useState(DB_MIN);
  const peakRef = useRef(DB_MIN);
  const holdUntilRef = useRef(0);

  levelDbRef.current = levelDb;

  useEffect(() => {
    let frame = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const current = levelDbRef.current;

      if (current >= peakRef.current) {
        peakRef.current = current;
        holdUntilRef.current = now + PEAK_HOLD_MS;
      } else if (now > holdUntilRef.current) {
        peakRef.current = Math.max(
          current,
          peakRef.current - PEAK_FALL_DB_PER_SEC * dt,
        );
      }

      setPeakDb(peakRef.current);
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  const fillPct = dbToRatio(levelDb) * 100;
  const peakPct = dbToRatio(peakDb) * 100;
  const clipping = levelDb >= -0.5;

  return (
    <div className="vu__channel" aria-label={`${name} ${levelDb.toFixed(1)} dB`}>
      <span className="vu__channel-label">{name}</span>
      <div className={`vu__bar${clipping ? " vu__bar--clip" : ""}`}>
        <div className="vu__track" aria-hidden="true">
          <div className="vu__gradient" />
          <div className="vu__mask" style={{ height: `${100 - fillPct}%` }} />
          <div className="vu__peak" style={{ bottom: `${peakPct}%` }} />
          <div className="vu__clip-zone" />
        </div>
      </div>
    </div>
  );
}

export function VuMeter({ left, right, label = "Master" }: VuMeterProps) {
  return (
    <section
      className="vu"
      role="meter"
      aria-label={`${label} stereo VU meter`}
      aria-valuemin={DB_MIN}
      aria-valuemax={DB_MAX}
    >
      <header className="vu__header">
        <h3 className="vu__title">{label}</h3>
        <span className="vu__unit">dBFS</span>
      </header>

      <div className="vu__body">
        <ChannelBar name="L" level={left} />
        <div className="vu__scale" aria-hidden="true">
          {SCALE_MARKS.map((db) => (
            <span
              key={db}
              className={`vu__scale-mark${db >= -3 ? " vu__scale-mark--hot" : ""}`}
              style={{ bottom: `${dbToRatio(db) * 100}%` }}
            >
              {db === 0 ? "0" : String(db)}
            </span>
          ))}
        </div>
        <ChannelBar name="R" level={right} />
      </div>
    </section>
  );
}
