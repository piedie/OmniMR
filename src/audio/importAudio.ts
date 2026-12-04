import { formatDurationLabel } from "./format";
import { setMediaBuffer } from "./mediaStore";
import { extractPeaks } from "./waveform";
import type { MediaItem, TrackChannelMode } from "../types";

const SUPPORTED_EXT = /\.(wav|wave|aiff|aif|mp3|m4a|aac|ogg|flac)$/i;

const MIME_BY_EXT: Record<string, string> = {
  ".wav": "audio/wav",
  ".wave": "audio/wav",
  ".aiff": "audio/aiff",
  ".aif": "audio/aiff",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".aac": "audio/aac",
  ".ogg": "audio/ogg",
  ".flac": "audio/flac",
};

export function isSupportedAudioFile(name: string, mime?: string): boolean {
  if (SUPPORTED_EXT.test(name)) return true;
  if (mime && mime.startsWith("audio/")) return true;
  return false;
}

export function guessAudioMime(name: string, mime?: string): string {
  if (mime && mime.startsWith("audio/")) return mime;
  const match = name.toLowerCase().match(/\.[a-z0-9]+$/);
  if (match && MIME_BY_EXT[match[0]]) return MIME_BY_EXT[match[0]]!;
  return "application/octet-stream";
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

/** Copy bytes into a fresh ArrayBuffer (required: decodeAudioData may detach). */
function copyToArrayBuffer(source: ArrayBuffer): ArrayBuffer {
  const copy = new ArrayBuffer(source.byteLength);
  new Uint8Array(copy).set(new Uint8Array(source));
  return copy;
}

async function decodeWithContext(
  audioContext: AudioContext,
  bytes: ArrayBuffer,
): Promise<AudioBuffer> {
  if (audioContext.state === "suspended") {
    await audioContext.resume();
  }
  // Prefer promise form; fall back if a host only supports the callback API.
  try {
    return await audioContext.decodeAudioData(copyToArrayBuffer(bytes));
  } catch (first) {
    try {
      return await new Promise<AudioBuffer>((resolve, reject) => {
        audioContext.decodeAudioData(copyToArrayBuffer(bytes), resolve, reject);
      });
    } catch (second) {
      const detail =
        second instanceof Error
          ? second.message
          : first instanceof Error
            ? first.message
            : String(first);
      throw new Error(`Decode failed (${detail})`);
    }
  }
}

/** Decode a File/Blob via Web Audio (WAV/AIFF/MP3/M4A as the host supports). */
export async function importAudioFile(
  file: File,
  audioContext: AudioContext,
): Promise<ImportResult> {
  const name = file.name || "audio";
  if (!isSupportedAudioFile(name, file.type)) {
    throw new Error(`Unsupported format: ${name}`);
  }

  const arrayBuffer = await file.arrayBuffer();
  if (arrayBuffer.byteLength === 0) {
    throw new Error("Empty file");
  }

  let buffer: AudioBuffer;
  try {
    buffer = await decodeWithContext(audioContext, arrayBuffer);
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new Error(`Cannot decode ${name}: ${detail}`);
  }

  if (!Number.isFinite(buffer.duration) || buffer.duration <= 0) {
    throw new Error(`Decoded ${name} has no duration`);
  }

  const durationMs = buffer.duration * 1000;
  const channels: TrackChannelMode =
    buffer.numberOfChannels >= 2 ? "stereo" : "mono";
  // Denserb peaks for longer files so waveforms stay readable when zoomed.
  const peakCount = Math.min(2048, Math.max(320, Math.round(buffer.duration * 40)));
  const peaks = extractPeaks(buffer, peakCount);
  const id = nextMediaId();

  setMediaBuffer(id, buffer);

  const item: MediaItem = {
    id,
    name,
    kind: "audio",
    durationMs,
    durationLabel: formatDurationLabel(durationMs),
    channels,
    sampleRate: buffer.sampleRate,
    peaks,
  };

  return { item, buffer };
}

/** Build a File from raw bytes (Tauri dialog/fs path). */
export function fileFromBytes(
  bytes: Uint8Array,
  name: string,
  mime?: string,
): File {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new File([copy], name, {
    type: guessAudioMime(name, mime),
  });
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
      errors.push(`${file.name || "file"}: ${message}`);
    }
  }

  return { imported, errors };
}
