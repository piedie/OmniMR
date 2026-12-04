import { formatDurationLabel } from "./format";
import { setMediaBuffer } from "./mediaStore";
import { extractPeaks } from "./waveform";
import type { MediaItem, TrackChannelMode } from "../types";

const SUPPORTED_EXT = /\.(wav|wave|aiff|aif|mp3|m4a|aac|ogg|flac)$/i;

export function isSupportedAudioFile(name: string, mime?: string): boolean {
  if (SUPPORTED_EXT.test(name)) return true;
  if (mime && mime.startsWith("audio/")) return true;
  return false;
}

let mediaSeq = 0;

export function nextMediaId(): string {
  mediaSeq += 1;
  return `m${Date.now().toString(36)}_${mediaSeq}`;
}

export type ImportResult = {
  item: MediaItem;
  buffer: AudioBuffer;
};

/** Decode a File/Blob via Web Audio (WAV/AIFF/MP3/M4A as the host supports). */
export async function importAudioFile(
  file: File,
  audioContext: AudioContext,
): Promise<ImportResult> {
  if (!isSupportedAudioFile(file.name, file.type)) {
    throw new Error(`Unsupported format: ${file.name}`);
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = await audioContext.decodeAudioData(arrayBuffer.slice(0));
  const durationMs = buffer.duration * 1000;
  const channels: TrackChannelMode =
    buffer.numberOfChannels >= 2 ? "stereo" : "mono";
  const peaks = extractPeaks(buffer, 320);
  const id = nextMediaId();

  setMediaBuffer(id, buffer);

  const item: MediaItem = {
    id,
    name: file.name,
    kind: "audio",
    durationMs,
    durationLabel: formatDurationLabel(durationMs),
    channels,
    sampleRate: buffer.sampleRate,
    peaks,
  };

  return { item, buffer };
}

export async function importAudioFiles(
  files: FileList | File[],
  audioContext: AudioContext,
): Promise<{ imported: MediaItem[]; errors: string[] }> {
  const list = Array.from(files);
  const imported: MediaItem[] = [];
  const errors: string[] = [];

  for (const file of list) {
    try {
      const result = await importAudioFile(file, audioContext);
      imported.push(result.item);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      errors.push(`${file.name}: ${message}`);
    }
  }

  return { imported, errors };
}
