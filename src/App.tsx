import { useEffect, useState } from "react";
import { EffectsPanel } from "./components/EffectsPanel";
import { Timeline } from "./components/Timeline";
import { TransportBar } from "./components/TransportBar";
import { Wordmark } from "./components/Wordmark";
import type { Track, TransportState } from "./types";
import "./App.css";

const DEFAULT_TRACKS: Track[] = [
  { id: "t1", name: "Track 1", color: "#FF5A3D", channelMode: "mono" },
  { id: "t2", name: "Track 2", color: "#2EB8A0", channelMode: "stereo" },
  { id: "t3", name: "Track 3", color: "#F5A623", channelMode: "mono" },
  { id: "t4", name: "Track 4", color: "#4A90E2", channelMode: "stereo" },
];

/** Visual-only project length for the playhead scaffold (~5 min). */
const PROJECT_LENGTH_MS = 5 * 60 * 1000;

export default function App() {
  const [tracks] = useState<Track[]>(DEFAULT_TRACKS);
  const [selectedTrackId, setSelectedTrackId] = useState<string>(
    DEFAULT_TRACKS[0].id,
  );
  const [transport, setTransport] = useState<TransportState>("stopped");
  const [currentMs, setCurrentMs] = useState(0);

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

  const selectedTrack =
    tracks.find((track) => track.id === selectedTrackId) ?? null;

  return (
    <div className="app-shell">
      <header className="app-chrome">
        <Wordmark />
        <p className="app-chrome__tagline">
          Multitrack montage for short radio reportages
        </p>
      </header>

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

      <main className="app-main">
        <Timeline
          tracks={tracks}
          selectedTrackId={selectedTrackId}
          playheadRatio={currentMs / PROJECT_LENGTH_MS}
          onSelectTrack={setSelectedTrackId}
        />
        <EffectsPanel track={selectedTrack} />
      </main>
    </div>
  );
}
