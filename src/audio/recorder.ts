import { formatDurationLabel } from "./format";
import { nextMediaId } from "./importAudio";
import { setMediaBuffer } from "./mediaStore";
import { extractPeaks } from "./waveform";
import type { MediaItem } from "../types";

export type RecordingResult = {
  item: MediaItem;
  buffer: AudioBuffer;
  startedAtMs: number;
};

/**
 * Capture the default mic into an AudioBuffer via the Web Audio graph.
 * Uses ScriptProcessor for broad WKWebView support (basic v1 path).
 */
export class MicRecorder {
  private context: AudioContext;
  private stream: MediaStream | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private processor: ScriptProcessorNode | null = null;
  private silent: GainNode | null = null;
  private chunks: Float32Array[] = [];
  private startedAtMs = 0;
  private recording = false;

  constructor(context: AudioContext) {
    this.context = context;
  }

  get isRecording(): boolean {
    return this.recording;
  }

  async start(timelineStartMs: number): Promise<void> {
    if (this.recording) return;
    if (this.context.state === "suspended") {
      await this.context.resume();
    }

    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });

    this.chunks = [];
    this.startedAtMs = Math.max(0, timelineStartMs);
    this.source = this.context.createMediaStreamSource(this.stream);
    // Stereo input downmixed by taking channel 0 in the processor.
    this.processor = this.context.createScriptProcessor(4096, 1, 1);
    this.silent = this.context.createGain();
    this.silent.gain.value = 0;

    this.processor.onaudioprocess = (event) => {
      if (!this.recording) return;
      const input = event.inputBuffer.getChannelData(0);
      this.chunks.push(new Float32Array(input));
    };

    this.source.connect(this.processor);
    this.processor.connect(this.silent);
    this.silent.connect(this.context.destination);
    this.recording = true;
  }

  async stop(): Promise<RecordingResult> {
    if (!this.recording) {
      throw new Error("Not recording");
    }
    this.recording = false;

    this.processor?.disconnect();
    this.source?.disconnect();
    this.silent?.disconnect();
    this.processor = null;
    this.source = null;
    this.silent = null;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;

    const total = this.chunks.reduce((n, c) => n + c.length, 0);
    if (total < this.context.sampleRate * 0.05) {
      this.chunks = [];
      throw new Error("Recording too short");
    }

    const merged = new Float32Array(total);
    let offset = 0;
    for (const chunk of this.chunks) {
      merged.set(chunk, offset);
      offset += chunk.length;
    }
    this.chunks = [];

    const buffer = this.context.createBuffer(
      1,
      merged.length,
      this.context.sampleRate,
    );
    buffer.copyToChannel(merged, 0);

    const durationMs = buffer.duration * 1000;
    const peaks = extractPeaks(
      buffer,
      Math.min(2048, Math.max(320, Math.round(buffer.duration * 40))),
    );
    const id = nextMediaId();
    const stamp = new Date().toISOString().slice(11, 19).replace(/:/g, "");
    const name = `Rec_${stamp}.wav`;

    setMediaBuffer(id, buffer);

    const item: MediaItem = {
      id,
      name,
      kind: "audio",
      durationMs,
      durationLabel: formatDurationLabel(durationMs),
      channels: "mono",
      sampleRate: buffer.sampleRate,
      peaks,
    };

    return { item, buffer, startedAtMs: this.startedAtMs };
  }

  cancel(): void {
    this.recording = false;
    this.chunks = [];
    this.processor?.disconnect();
    this.source?.disconnect();
    this.silent?.disconnect();
    this.processor = null;
    this.source = null;
    this.silent = null;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
  }
}
