export type TrackChannelMode = "mono" | "stereo";

export type Track = {
  id: string;
  name: string;
  color: string;
  channelMode: TrackChannelMode;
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
