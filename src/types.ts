export type TrackChannelMode = "mono" | "stereo";

export type Track = {
  id: string;
  name: string;
  color: string;
  channelMode: TrackChannelMode;
};

export type TransportState = "stopped" | "playing" | "paused";
