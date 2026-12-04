import { dbToGain } from "./format";
import { getMediaBuffer } from "./mediaStore";
import type { Clip, Track } from "../types";

export type MixerLevels = { left: number; right: number };

type ActiveVoice = {
  source: AudioBufferSourceNode;
  clipGain: GainNode;
  trackGain: GainNode;
  panner: StereoPannerNode;
  clipId: string;
  trackId: string;
};

/**
 * Real-time multitrack mixer built on Web Audio.
 * Applies per-clip gain/fades and per-track mute/solo/level/pan.
 * Crossfade: overlapping/adjacent clips use their fade envelopes so both
 * play through the overlap (equal-power via linear fade ramps).
 */
export class MontageMixer {
  readonly context: AudioContext;
  private master: GainNode;
  private analyser: AnalyserNode;
  private voices: ActiveVoice[] = [];
  private playing = false;
  private playOriginContext = 0;
  private playOriginMs = 0;
  private levelBuf: Float32Array;

  constructor(context?: AudioContext) {
    this.context = context ?? new AudioContext();
    this.master = this.context.createGain();
    this.analyser = this.context.createAnalyser();
    this.analyser.fftSize = 2048;
    this.analyser.smoothingTimeConstant = 0.35;
    this.master.connect(this.analyser);
    this.analyser.connect(this.context.destination);
    this.levelBuf = new Float32Array(this.analyser.fftSize);
  }

  async ensureRunning(): Promise<void> {
    if (this.context.state === "suspended") {
      await this.context.resume();
    }
  }

  get isPlaying(): boolean {
    return this.playing;
  }

  /** Timeline position corresponding to "now" while playing. */
  getCurrentMs(): number {
    if (!this.playing) return this.playOriginMs;
    const elapsed =
      (this.context.currentTime - this.playOriginContext) * 1000;
    return this.playOriginMs + elapsed;
  }

  stop(): void {
    for (const voice of this.voices) {
      try {
        voice.source.stop();
      } catch {
        /* already stopped */
      }
      voice.source.disconnect();
      voice.clipGain.disconnect();
      voice.trackGain.disconnect();
      voice.panner.disconnect();
    }
    this.voices = [];
    this.playing = false;
  }

  pause(): number {
    const ms = this.getCurrentMs();
    this.playOriginMs = ms;
    this.stop();
    return ms;
  }

  /**
   * Schedule the mix from `startMs`. Clips that straddle startMs begin mid-clip.
   */
  play(clips: Clip[], tracks: Track[], startMs: number): void {
    this.stop();
    this.playOriginMs = Math.max(0, startMs);
    this.playOriginContext = this.context.currentTime;
    this.playing = true;

    const anySolo = tracks.some((t) => t.solo);
    const trackMap = new Map(tracks.map((t) => [t.id, t]));

    for (const clip of clips) {
      const track = trackMap.get(clip.trackId);
      if (!track) continue;

      const audible =
        !track.muted && (!anySolo || track.solo);
      const buffer = getMediaBuffer(clip.mediaId);
      if (!buffer) continue;

      const clipEnd = clip.startMs + clip.durationMs;
      if (clipEnd <= this.playOriginMs) continue;

      const localOffsetMs = Math.max(0, this.playOriginMs - clip.startMs);
      const remainMs = clip.durationMs - localOffsetMs;
      if (remainMs <= 0) continue;

      const sourceOffsetSec = (clip.offsetMs + localOffsetMs) / 1000;
      const durationSec = remainMs / 1000;
      const when =
        this.context.currentTime +
        Math.max(0, (clip.startMs + localOffsetMs - this.playOriginMs) / 1000);

      const source = this.context.createBufferSource();
      source.buffer = buffer;

      const clipGain = this.context.createGain();
      const trackGain = this.context.createGain();
      const panner = this.context.createStereoPanner();

      this.applyClipEnvelope(
        clipGain.gain,
        clip,
        localOffsetMs,
        when,
        this.context.currentTime,
      );

      trackGain.gain.value = audible ? dbToGain(track.gainDb) : 0;
      panner.pan.value = track.pan;

      source.connect(clipGain);
      clipGain.connect(panner);
      panner.connect(trackGain);
      trackGain.connect(this.master);

      try {
        source.start(when, sourceOffsetSec, durationSec);
      } catch {
        continue;
      }

      this.voices.push({
        source,
        clipGain,
        trackGain,
        panner,
        clipId: clip.id,
        trackId: clip.trackId,
      });
    }
  }

  /** Live-update track mute/solo/level/pan without restarting. */
  syncTracks(tracks: Track[]): void {
    const anySolo = tracks.some((t) => t.solo);
    const trackMap = new Map(tracks.map((t) => [t.id, t]));
    for (const voice of this.voices) {
      const track = trackMap.get(voice.trackId);
      if (!track) continue;
      const audible = !track.muted && (!anySolo || track.solo);
      voice.trackGain.gain.setTargetAtTime(
        audible ? dbToGain(track.gainDb) : 0,
        this.context.currentTime,
        0.015,
      );
      voice.panner.pan.setTargetAtTime(
        track.pan,
        this.context.currentTime,
        0.015,
      );
    }
  }

  readLevels(): MixerLevels {
    this.analyser.getFloatTimeDomainData(this.levelBuf);
    let left = 0;
    let right = 0;
    // Analyser is mono sum; approximate L/R with alternating peaks.
    for (let i = 0; i < this.levelBuf.length; i += 1) {
      const v = Math.abs(this.levelBuf[i] ?? 0);
      if (i % 2 === 0) left = Math.max(left, v);
      else right = Math.max(right, v);
    }
    // Soft knee toward 0…1 meter scale
    return {
      left: Math.min(1, left * 2.2),
      right: Math.min(1, right * 2.2),
    };
  }

  private applyClipEnvelope(
    param: AudioParam,
    clip: Clip,
    localOffsetMs: number,
    when: number,
    now: number,
  ): void {
    const base = dbToGain(clip.gainDb);
    const fadeIn = clip.fadeInMs;
    const fadeOut = clip.fadeOutMs;
    const dur = clip.durationMs;

    param.cancelScheduledValues(now);
    param.setValueAtTime(0.0001, Math.max(now, when - 0.001));

    // Position within clip at schedule start
    if (localOffsetMs < fadeIn && fadeIn > 0) {
      const t0 = when;
      const remainFade = (fadeIn - localOffsetMs) / 1000;
      const startGain = base * (localOffsetMs / fadeIn);
      param.setValueAtTime(Math.max(0.0001, startGain), t0);
      param.linearRampToValueAtTime(base, t0 + remainFade);
    } else {
      param.setValueAtTime(base, when);
    }

    if (fadeOut > 0) {
      const fadeOutStartLocal = dur - fadeOut;
      if (localOffsetMs < fadeOutStartLocal) {
        const fadeOutWhen =
          when + (fadeOutStartLocal - localOffsetMs) / 1000;
        param.setValueAtTime(base, fadeOutWhen);
        param.linearRampToValueAtTime(
          0.0001,
          fadeOutWhen + fadeOut / 1000,
        );
      } else {
        const intoFade = localOffsetMs - fadeOutStartLocal;
        const startGain = base * (1 - intoFade / fadeOut);
        const remain = (fadeOut - intoFade) / 1000;
        param.setValueAtTime(Math.max(0.0001, startGain), when);
        param.linearRampToValueAtTime(0.0001, when + remain);
      }
    }
  }
}

let sharedMixer: MontageMixer | null = null;

export function getMixer(): MontageMixer {
  if (!sharedMixer) {
    sharedMixer = new MontageMixer();
  }
  return sharedMixer;
}
