export type TrackChannelMode = "mono" | "stereo";

export type Track = {
  id: string;
  name: string;
  color: string;
  channelMode: TrackChannelMode;
  /** Track gain in dB (−60 … +12). */
  gainDb: number;
  /** Pan −1 (L) … 0 (C) … +1 (R). */
  pan: number;
  muted: boolean;
  solo: boolean;
  recordArmed: boolean;
};

export type TransportState = "stopped" | "playing" | "paused";

export type MediaItem = {
  id: string;
  name: string;
  kind: "audio";
  durationMs: number;
  durationLabel: string;
  channels: TrackChannelMode;
  sampleRate: number;
  /** Peak envelope for waveform drawing (0…1). */
  peaks: number[];
};

/** A placed clip on the timeline. */
export type Clip = {
  id: string;
  mediaId: string;
  trackId: string;
  name: string;
  /** Timeline start position (ms). */
  startMs: number;
  /** Offset into the source media (ms). */
  offsetMs: number;
  /** Visible/playable duration on the timeline (ms). */
  durationMs: number;
  /** Per-clip gain in dB. */
  gainDb: number;
  /** Fade-in length (ms) from clip start. */
  fadeInMs: number;
  /** Fade-out length (ms) ending at clip end. */
  fadeOutMs: number;
};

export type Marker = {
  id: string;
  name: string;
  timeMs: number;
};

export type EditToolId =
  | "select"
  | "razor"
  | "cut"
  | "split"
  | "copy"
  | "paste"
  | "delete";

export type TrackPatch = Partial<
  Pick<Track, "gainDb" | "pan" | "muted" | "solo" | "recordArmed">
>;

export type ClipPatch = Partial<
  Pick<
    Clip,
    | "startMs"
    | "offsetMs"
    | "durationMs"
    | "gainDb"
    | "fadeInMs"
    | "fadeOutMs"
    | "trackId"
  >
>;
