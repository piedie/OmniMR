/** MM:SS.cc with hundredths of a second. */
export function formatTimecode(ms: number): string {
  const clamped = Math.max(0, ms);
  const totalHundredths = Math.floor(clamped / 10);
  const hundredths = totalHundredths % 100;
  const totalSeconds = Math.floor(totalHundredths / 100);
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60) % 60;
  const hours = Math.floor(totalSeconds / 3600);
  const body = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${String(hundredths).padStart(2, "0")}`;
  return hours > 0 ? `${String(hours).padStart(2, "0")}:${body}` : body;
}

export function formatDurationLabel(ms: number): string {
  return formatTimecode(ms);
}

export function dbToGain(db: number): number {
  if (db <= -60) return 0;
  return Math.pow(10, db / 20);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
