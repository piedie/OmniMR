import { useEffect, useState } from "react";
import { EditToolbar } from "./components/EditToolbar";
import { EffectsPanel } from "./components/EffectsPanel";
import { MediaBin } from "./components/MediaBin";
import { Timeline } from "./components/Timeline";
import { TransportBar } from "./components/TransportBar";
import { VuMeter } from "./components/VuMeter";
import { Wordmark } from "./components/Wordmark";
import type {
  EditToolId,
  MediaItem,
  Track,
  TrackPatch,
  TransportState,
} from "./types";
import "./App.css";

const DEFAULT_TRACKS: Track[] = [
  {
    id: "t1",
    name: "Track 1",
    color: "#E85D4C",
    channelMode: "mono",
    gainDb: 0,
    pan: 0,
    muted: false,
    solo: false,
    recordArmed: false,
  },
  {
    id: "t2",
    name: "Track 2",
    color: "#2EBEA8",
    channelMode: "stereo",
    gainDb: -2.5,
    pan: -0.2,
    muted: false,
    solo: false,
    recordArmed: false,
  },
  {
    id: "t3",
    name: "Track 3",
    color: "#E0A12B",
    channelMode: "mono",
    gainDb: 1.5,
    pan: 0.15,
    muted: false,
    solo: false,
    recordArmed: false,
  },
  {
    id: "t4",
    name: "Track 4",
    color: "#4C8FDB",
    channelMode: "stereo",
    gainDb: 0,
    pan: 0,
    muted: false,
    solo: false,
    recordArmed: false,
  },
];

/** Demo bin contents so the left pane shows real list chrome + empty-state copy nearby. */
const PLACEHOLDER_MEDIA: MediaItem[] = [
  {
    id: "m1",
    name: "VO_intro_take2.wav",
    kind: "audio",
    durationLabel: "00:42.18",
    channels: "mono",
  },
  {
    id: "m2",
    name: "bed_soft_keys.wav",
    kind: "audio",
    durationLabel: "02:15.00",
    channels: "stereo",
  },
  {
    id: "m3",
    name: "ambience_street.m4a",
    kind: "audio",
    durationLabel: "01:03.44",
    channels: "stereo",
  },
];

/** Visual-only project length for the playhead scaffold (~5 min). */
const PROJECT_LENGTH_MS = 5 * 60 * 1000;

export default function App() {
  const [tracks, setTracks] = useState<Track[]>(DEFAULT_TRACKS);
  const [mediaItems] = useState<MediaItem[]>(PLACEHOLDER_MEDIA);

  const updateTrack = (id: string, patch: TrackPatch) => {
    setTracks((prev) =>
      prev.map((track) => (track.id === id ? { ...track, ...patch } : track)),
    );
  };
  const [selectedTrackId, setSelectedTrackId] = useState<string>(
    DEFAULT_TRACKS[0].id,
  );
  const [transport, setTransport] = useState<TransportState>("stopped");
  const [currentMs, setCurrentMs] = useState(0);
  const [activeTool, setActiveTool] = useState<EditToolId>("select");
  const [vuLeft, setVuLeft] = useState(0.08);
  const [vuRight, setVuRight] = useState(0.06);

  useEffect(() => {
    if (transport !== "playing") return;

    const startedAt = performance.now();
    const offset = currentMs;
    let frame = 0;

    const tick = (now: number) => {
      const next = Math.min(PROJECT_LENGTH_MS, offset + (now - startedAt));
      setCurrentMs(next);
      if (next >= PROJECT_LENGTH_MS) {
        setTransport("stopped");
        return;
      }
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // Intentionally omit currentMs: capture offset at play start only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transport]);

  useEffect(() => {
    if (transport !== "playing") {
      setVuLeft(0.05);
      setVuRight(0.04);
      return;
    }

    const id = window.setInterval(() => {
      // Mock program levels ~−12…−3 dBFS with occasional hotter peaks.
      const pulse = 0.28 + Math.random() * 0.5;
      setVuLeft(Math.min(1, pulse + (Math.random() - 0.5) * 0.14));
      setVuRight(Math.min(1, pulse + (Math.random() - 0.5) * 0.18));
    }, 70);

    return () => window.clearInterval(id);
  }, [transport]);

  const selectedTrack =
    tracks.find((track) => track.id === selectedTrackId) ?? null;

  return (
    <div className="app-shell">
      <header className="app-chrome">
        <Wordmark />
        <EditToolbar activeTool={activeTool} onSelectTool={setActiveTool} />
        <TransportBar
          state={transport}
          currentMs={currentMs}
          onPlay={() => setTransport("playing")}
          onPause={() => setTransport("paused")}
          onStop={() => {
            setTransport("stopped");
            setCurrentMs(0);
          }}
          onToStart={() => {
            setCurrentMs(0);
            if (transport === "playing") setTransport("paused");
          }}
        />
      </header>

      <main className="app-main">
        <MediaBin items={mediaItems} />
        <Timeline
          tracks={tracks}
          selectedTrackId={selectedTrackId}
          playheadRatio={currentMs / PROJECT_LENGTH_MS}
          onSelectTrack={setSelectedTrackId}
          onTrackChange={updateTrack}
        />
        <aside className="right-rail" aria-label="Effects and meters">
          <EffectsPanel track={selectedTrack} />
          <VuMeter left={vuLeft} right={vuRight} label="Master" />
        </aside>
      </main>
    </div>
  );
}
