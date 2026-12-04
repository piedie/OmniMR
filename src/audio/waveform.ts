const DEFAULT_PEAKS = 256;

/** Downsample an AudioBuffer into a peak envelope for drawing. */
export function extractPeaks(
  buffer: AudioBuffer,
  peakCount = DEFAULT_PEAKS,
): number[] {
  const channels = buffer.numberOfChannels;
  const length = buffer.length;
  if (length === 0 || peakCount <= 0) return [];

  const peaks = new Array<number>(peakCount).fill(0);
  const block = Math.max(1, Math.floor(length / peakCount));

  for (let i = 0; i < peakCount; i += 1) {
    const start = i * block;
    const end = Math.min(length, start + block);
    let peak = 0;
    for (let ch = 0; ch < channels; ch += 1) {
      const data = buffer.getChannelData(ch);
      for (let s = start; s < end; s += 1) {
        const v = Math.abs(data[s] ?? 0);
        if (v > peak) peak = v;
      }
    }
    peaks[i] = Math.min(1, peak);
  }

  return peaks;
}

/** Slice peaks for a clip's source region. */
export function slicePeaks(
  peaks: number[],
  mediaDurationMs: number,
  offsetMs: number,
  durationMs: number,
): number[] {
  if (peaks.length === 0 || mediaDurationMs <= 0) return [];
  const startRatio = offsetMs / mediaDurationMs;
  const endRatio = (offsetMs + durationMs) / mediaDurationMs;
  const start = Math.floor(startRatio * peaks.length);
  const end = Math.max(start + 1, Math.ceil(endRatio * peaks.length));
  return peaks.slice(start, end);
}
