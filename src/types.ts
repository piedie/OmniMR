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
  durationLabel: string;
  channels: TrackChannelMode;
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
