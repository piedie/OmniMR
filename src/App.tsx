import { useEffect, useMemo, useRef, useState } from "react";
import {
  applyClipPatch,
  deleteClips,
  nextClipId,
  splitClipAt,
  splitClipsAtPlayhead,
} from "./audio/editOps";
import { importAudioFiles } from "./audio/importAudio";
import { getMixer } from "./audio/mixer";
import { pickAudioFilesNative } from "./audio/pickFiles";
import { MicRecorder } from "./audio/recorder";
import { EditToolbar } from "./components/EditToolbar";
import { EffectsPanel } from "./components/EffectsPanel";
import { MediaBin } from "./components/MediaBin";
import { Timeline } from "./components/Timeline";
import { TransportBar } from "./components/TransportBar";
import { VuMeter } from "./components/VuMeter";
import { Wordmark } from "./components/Wordmark";
import type {
  Clip,
  EditToolId,
  Marker,
  MediaItem,
  Track,
  TrackPatch,
  TransportState,
} from "./types";
import "./App.css";

const TRACK_COLORS = ["#E85D4C", "#2EBEA8", "#E0A12B", "#4C8FDB", "#9B6BFF", "#E06B9A"];

const DEFAULT_TRACKS: Track[] = [
  {
    id: "t1",
    name: "Track 1",
    color: TRACK_COLORS[0]!,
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
    color: TRACK_COLORS[1]!,
    channelMode: "stereo",
    gainDb: 0,
    pan: 0,
    muted: false,
    solo: false,
    recordArmed: false,
  },
  {
    id: "t3",
    name: "Track 3",
    color: TRACK_COLORS[2]!,
    channelMode: "mono",
    gainDb: 0,
    pan: 0,
    muted: false,
    solo: false,
    recordArmed: false,
  },
  {
    id: "t4",
    name: "Track 4",
    color: TRACK_COLORS[3]!,
    channelMode: "stereo",
    gainDb: 0,
    pan: 0,
    muted: false,
    solo: false,
    recordArmed: false,
  },
];

const EMPTY_PROJECT_MS = 5 * 60 * 1000;
const MAX_PROJECT_MS = 2 * 60 * 60 * 1000;

/** Fit the timeline to content so short imports stay editable (not ~6px wide). */
function computeProjectLengthMs(clips: Clip[]): number {
  if (clips.length === 0) return EMPTY_PROJECT_MS;
  const end = Math.max(...clips.map((c) => c.startMs + c.durationMs));
  const fitted = Math.max(15_000, end * 1.35 + 2_000);
  return Math.min(MAX_PROJECT_MS, fitted);
}

export default function App() {
  const [tracks, setTracks] = useState<Track[]>(DEFAULT_TRACKS);
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [clips, setClips] = useState<Clip[]>([]);
  const [markers] = useState<Marker[]>([]);
  const [clipboard, setClipboard] = useState<Clip | null>(null);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [selectedTrackId, setSelectedTrackId] = useState<string>(
    DEFAULT_TRACKS[0]!.id,
  );
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [selectedMediaId, setSelectedMediaId] = useState<string | null>(null);
  const [transport, setTransport] = useState<TransportState>("stopped");
  const [currentMs, setCurrentMs] = useState(0);
  const [activeTool, setActiveTool] = useState<EditToolId>("select");
  const [vuLeft, setVuLeft] = useState(0.05);
  const [vuRight, setVuRight] = useState(0.04);
  const [horizontalZoom, setHorizontalZoom] = useState(1);
  const [recording, setRecording] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const clipsRef = useRef(clips);
  const tracksRef = useRef(tracks);
  const mediaItemsRef = useRef(mediaItems);
  const currentMsRef = useRef(currentMs);
  const recorderRef = useRef<MicRecorder | null>(null);
  const recordTimerRef = useRef<number | null>(null);
  clipsRef.current = clips;
  tracksRef.current = tracks;
  mediaItemsRef.current = mediaItems;
  currentMsRef.current = currentMs;

  const projectLengthMs = useMemo(
    () => computeProjectLengthMs(clips),
    [clips],
  );

  const updateTrack = (id: string, patch: TrackPatch) => {
    setTracks((prev) =>
      prev.map((track) => (track.id === id ? { ...track, ...patch } : track)),
    );
  };

  // Keep mixer track gains in sync while playing.
  useEffect(() => {
    if (transport !== "playing") return;
    getMixer().syncTracks(tracks);
  }, [tracks, transport]);

  // Transport clock + VU from real analyser (skip while mic-recording).
  useEffect(() => {
    if (transport !== "playing" || recording) {
      if (!recording) {
        setVuLeft(0.04);
        setVuRight(0.03);
      }
      return;
    }

    let frame = 0;
    const tick = () => {
      const mixer = getMixer();
      const next = Math.min(projectLengthMs, mixer.getCurrentMs());
      setCurrentMs(next);
      const levels = mixer.readLevels();
      setVuLeft(levels.left);
      setVuRight(levels.right);
      if (next >= projectLengthMs) {
        mixer.stop();
        setTransport("stopped");
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [transport, projectLengthMs, recording]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      if (event.key === " " || event.code === "Space") {
        event.preventDefault();
        if (transport === "playing") {
          void handlePause();
        } else {
          void handlePlay();
        }
        return;
      }
      if (event.key === "Delete" || event.key === "Backspace") {
        if (selectedClipId) {
          event.preventDefault();
          handleDelete();
        }
        return;
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "x") {
        event.preventDefault();
        handleCut();
        return;
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "c") {
        event.preventDefault();
        handleCopy();
        return;
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "v") {
        event.preventDefault();
        handlePaste();
        return;
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "b") {
        event.preventDefault();
        handleSplit();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transport, selectedClipId, clipboard, currentMs, selectedTrackId, clips]);

  const placeMediaItem = (
    trackId: string,
    media: MediaItem,
    startMs: number,
  ) => {
    const clip: Clip = {
      id: nextClipId(),
      mediaId: media.id,
      trackId,
      name: media.name,
      startMs: Math.max(0, startMs),
      offsetMs: 0,
      durationMs: media.durationMs,
      gainDb: 0,
      fadeInMs: Math.min(20, media.durationMs / 10),
      fadeOutMs: Math.min(20, media.durationMs / 10),
    };
    setClips((prev) => [...prev, clip]);
    setSelectedClipId(clip.id);
    setSelectedTrackId(trackId);
  };

  const placeMedia = (trackId: string, mediaId: string, startMs: number) => {
    const media = mediaItemsRef.current.find((m) => m.id === mediaId);
    if (!media) {
      setImportError(
        "Could not place clip — media id missing. Try Import again, then Place / double-click.",
      );
      return;
    }
    placeMediaItem(trackId, media, startMs);
    setStatusMessage(null);
  };

  const placeAtPlayhead = (mediaId: string) => {
    placeMedia(selectedTrackId, mediaId, currentMsRef.current);
  };

  const handleImport = async (
    files: FileList | File[],
    opts?: { autoPlace?: boolean },
  ): Promise<MediaItem[]> => {
    setImporting(true);
    setImportError(null);
    try {
      const mixer = getMixer();
      await mixer.ensureRunning();
      const { imported, errors } = await importAudioFiles(files, mixer.context);
      if (imported.length > 0) {
        setMediaItems((prev) => [...prev, ...imported]);
        mediaItemsRef.current = [...mediaItemsRef.current, ...imported];
        const last = imported[imported.length - 1]!;
        setSelectedMediaId(last.id);
        // Auto-place so Mac users can play/edit even if drag fails.
        if (opts?.autoPlace !== false) {
          placeMediaItem(selectedTrackId, last, currentMsRef.current);
          setStatusMessage(
            `Placed “${last.name}” on ${tracksRef.current.find((t) => t.id === selectedTrackId)?.name ?? "track"} at playhead. Drag the clip to move; use Place / double-click for more.`,
          );
        }
      }
      if (errors.length > 0) {
        setImportError(errors.join("; "));
      }
      return imported;
    } catch (err) {
      setImportError(err instanceof Error ? err.message : String(err));
      return [];
    } finally {
      setImporting(false);
    }
  };

  const handleImportClick = async () => {
    const native = await pickAudioFilesNative();
    if (native === null) {
      const input = document.querySelector(
        '.media-bin input[type="file"]',
      ) as HTMLInputElement | null;
      input?.click();
      return;
    }
    if (native.length > 0) {
      await handleImport(native);
    }
  };

  const handleDropFiles = async (
    trackId: string,
    files: File[],
    startMs: number,
  ) => {
    const imported = await handleImport(files, { autoPlace: false });
    let offset = 0;
    for (const item of imported) {
      placeMediaItem(trackId, item, startMs + offset);
      offset += Math.min(250, item.durationMs * 0.05);
    }
  };

  const stopRecordingInternal = async () => {
    const recorder = recorderRef.current;
    if (!recorder?.isRecording) {
      setRecording(false);
      return;
    }
    if (recordTimerRef.current != null) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    try {
      const result = await recorder.stop();
      setMediaItems((prev) => [...prev, result.item]);
      mediaItemsRef.current = [...mediaItemsRef.current, result.item];
      setSelectedMediaId(result.item.id);

      const armed = tracksRef.current.filter((t) => t.recordArmed);
      const targets = armed.length > 0 ? armed : tracksRef.current.slice(0, 1);
      for (const track of targets) {
        placeMediaItem(track.id, result.item, result.startedAtMs);
      }
      setStatusMessage(
        `Recorded ${result.item.durationLabel} onto ${targets.map((t) => t.name).join(", ")}.`,
      );
    } catch (err) {
      setImportError(err instanceof Error ? err.message : String(err));
    } finally {
      setRecording(false);
      setTransport("paused");
    }
  };

  const handleToggleRecord = async () => {
    if (recording) {
      await stopRecordingInternal();
      return;
    }

    const armed = tracksRef.current.filter((t) => t.recordArmed);
    if (armed.length === 0) {
      setImportError("Arm a track with R before recording.");
      return;
    }

    try {
      if (transport === "playing") {
        getMixer().stop();
      }
      const mixer = getMixer();
      await mixer.ensureRunning();
      const recorder = recorderRef.current ?? new MicRecorder(mixer.context);
      recorderRef.current = recorder;
      const startMs = currentMsRef.current;
      await recorder.start(startMs);
      setRecording(true);
      setTransport("playing");
      setStatusMessage(
        `Recording onto ${armed.map((t) => t.name).join(", ")}… press Rec again to stop.`,
      );
      const startedAt = performance.now();
      recordTimerRef.current = window.setInterval(() => {
        setCurrentMs(startMs + (performance.now() - startedAt));
      }, 50);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setImportError(
        `Microphone failed: ${message}. Allow mic access for OmniMR on macOS.`,
      );
      setRecording(false);
    }
  };

  const handlePlay = async () => {
    if (clipsRef.current.length === 0) {
      setStatusMessage(
        "Nothing to play yet — Import places a clip automatically, or select media and press Place / double-click / drag onto a lane.",
      );
      return;
    }
    const mixer = getMixer();
    await mixer.ensureRunning();
    mixer.play(clipsRef.current, tracksRef.current, currentMs);
    setTransport("playing");
    setStatusMessage(null);
  };

  const handlePause = async () => {
    const ms = getMixer().pause();
    setCurrentMs(ms);
    setTransport("paused");
  };

  const handleStop = () => {
    if (recording) {
      void stopRecordingInternal().then(() => {
        getMixer().stop();
        setTransport("stopped");
        setCurrentMs(0);
      });
      return;
    }
    getMixer().stop();
    setTransport("stopped");
    setCurrentMs(0);
  };

  const handleToStart = () => {
    if (transport === "playing") {
      getMixer().stop();
      setTransport("paused");
    }
    setCurrentMs(0);
  };

  const handleSeek = (ms: number) => {
    const next = Math.max(0, Math.min(projectLengthMs, ms));
    if (transport === "playing") {
      getMixer().play(clipsRef.current, tracksRef.current, next);
    }
    setCurrentMs(next);
  };

  const patchClip = (clipId: string, patch: Parameters<typeof applyClipPatch>[1]) => {
    setClips((prev) =>
      prev.map((c) => (c.id === clipId ? applyClipPatch(c, patch) : c)),
    );
  };

  const handleRazor = (clipId: string, timeMs: number) => {
    setClips((prev) => {
      const clip = prev.find((c) => c.id === clipId);
      if (!clip) return prev;
      const parts = splitClipAt(clip, timeMs);
      if (!parts) return prev;
      return prev.flatMap((c) => (c.id === clipId ? parts : [c]));
    });
    setSelectedClipId(null);
  };

  const handleSplit = () => {
    setClips((prev) => {
      const next = splitClipsAtPlayhead(
        prev,
        selectedClipId,
        currentMs,
        selectedTrackId,
      );
      // Keep selection on the right-hand piece under the playhead when possible.
      if (selectedClipId) {
        const right = next.find(
          (c) =>
            c.id !== selectedClipId &&
            Math.abs(c.startMs - currentMs) < 1 &&
            (prev.find((p) => p.id === selectedClipId)?.trackId === c.trackId),
        );
        if (right) {
          queueMicrotask(() => setSelectedClipId(right.id));
        }
      }
      return next;
    });
  };

  const handleDelete = () => {
    if (!selectedClipId) return;
    setClips((prev) => deleteClips(prev, [selectedClipId]));
    setSelectedClipId(null);
  };

  const handleCopy = () => {
    const clip = clips.find((c) => c.id === selectedClipId);
    if (clip) setClipboard({ ...clip });
  };

  const handleCut = () => {
    const clip = clips.find((c) => c.id === selectedClipId);
    if (!clip) return;
    setClipboard({ ...clip });
    setClips((prev) => deleteClips(prev, [clip.id]));
    setSelectedClipId(null);
  };

  const handlePaste = () => {
    if (!clipboard) return;
    const pasted: Clip = {
      ...clipboard,
      id: nextClipId(),
      trackId: selectedTrackId,
      startMs: currentMs,
    };
    setClips((prev) => [...prev, pasted]);
    setSelectedClipId(pasted.id);
  };

  const handleAddTrack = () => {
    setTracks((prev) => {
      if (prev.length >= 6) return prev;
      const n = prev.length + 1;
      return [
        ...prev,
        {
          id: `t${n}_${Date.now().toString(36)}`,
          name: `Track ${n}`,
          color: TRACK_COLORS[(n - 1) % TRACK_COLORS.length]!,
          channelMode: n % 2 === 0 ? "stereo" : "mono",
          gainDb: 0,
          pan: 0,
          muted: false,
          solo: false,
          recordArmed: false,
        },
      ];
    });
  };

  const selectedTrack =
    tracks.find((track) => track.id === selectedTrackId) ?? null;
  const toolMode: "select" | "razor" =
    activeTool === "razor" ? "razor" : "select";
  const canRecord = tracks.some((t) => t.recordArmed);

  return (
    <div className="app-shell">
      <header className="app-chrome">
        <Wordmark />
        <EditToolbar
          activeTool={activeTool === "razor" ? "razor" : "select"}
          canEditSelection={Boolean(selectedClipId)}
          canPaste={Boolean(clipboard)}
          onSelectTool={setActiveTool}
          onCut={handleCut}
          onSplit={handleSplit}
          onCopy={handleCopy}
          onPaste={handlePaste}
          onDelete={handleDelete}
        />
        <TransportBar
          state={transport}
          currentMs={currentMs}
          horizontalZoom={horizontalZoom}
          projectLengthMs={projectLengthMs}
          recording={recording}
          canRecord={canRecord}
          onPlay={() => {
            void handlePlay();
          }}
          onPause={() => {
            void handlePause();
          }}
          onStop={handleStop}
          onToStart={handleToStart}
          onToggleRecord={() => {
            void handleToggleRecord();
          }}
          onHorizontalZoomChange={setHorizontalZoom}
        />
      </header>

      {importError ? (
        <div className="app-banner" role="alert">
          {importError}
          <button type="button" onClick={() => setImportError(null)}>
            Dismiss
          </button>
        </div>
      ) : null}

      {statusMessage ? (
        <div className="app-banner app-banner--info" role="status">
          {statusMessage}
          <button type="button" onClick={() => setStatusMessage(null)}>
            Dismiss
          </button>
        </div>
      ) : null}

      <main className="app-main">
        <MediaBin
          items={mediaItems}
          selectedMediaId={selectedMediaId}
          importing={importing}
          projectLengthMs={projectLengthMs}
          canPlace={Boolean(selectedTrackId)}
          onImportFiles={(files) => {
            void handleImport(files);
          }}
          onImportClick={() => {
            void handleImportClick();
          }}
          onSelectMedia={setSelectedMediaId}
          onPlaceMedia={(mediaId, trackId, startMs) => {
            placeMedia(trackId, mediaId, startMs);
          }}
          onPlaceAtPlayhead={placeAtPlayhead}
        />
        <Timeline
          tracks={tracks}
          clips={clips}
          mediaItems={mediaItems}
          selectedTrackId={selectedTrackId}
          selectedClipId={selectedClipId}
          selectedMediaId={selectedMediaId}
          playheadMs={currentMs}
          projectLengthMs={projectLengthMs}
          horizontalZoom={horizontalZoom}
          tool={toolMode}
          recording={recording}
          onSelectTrack={(id) => {
            setSelectedTrackId(id);
          }}
          onClearClipSelection={() => setSelectedClipId(null)}
          onTrackChange={updateTrack}
          onSelectClip={(id) => {
            setSelectedClipId(id);
            const clip = clips.find((c) => c.id === id);
            if (clip) setSelectedTrackId(clip.trackId);
          }}
          onMoveClip={(id, startMs) => patchClip(id, { startMs })}
          onRazorClip={handleRazor}
          onFadeChange={(id, edge, fadeMs) =>
            patchClip(
              id,
              edge === "in" ? { fadeInMs: fadeMs } : { fadeOutMs: fadeMs },
            )
          }
          onGainChange={(id, gainDb) => patchClip(id, { gainDb })}
          onDropMedia={placeMedia}
          onDropFiles={(trackId, files, startMs) => {
            void handleDropFiles(trackId, files, startMs);
          }}
          onPlaceSelectedMedia={(trackId, startMs) => {
            if (selectedMediaId) placeMedia(trackId, selectedMediaId, startMs);
          }}
          onAddTrack={handleAddTrack}
          onSeek={handleSeek}
          onHorizontalZoomChange={setHorizontalZoom}
        />
        <aside className="right-rail" aria-label="Effects and meters">
          <EffectsPanel track={selectedTrack} />
          <div className="stub-panel" aria-label="Markers and recording">
            <h2 className="stub-panel__title">Markers / Record</h2>
            <p className="stub-panel__copy">
              Markers still stubbed ({markers.length}). Recording: arm track(s)
              with <strong>R</strong>, then press <strong>Rec</strong> in
              transport. Stop with Rec or Stop — clip lands at punch-in.
            </p>
          </div>
          <VuMeter left={vuLeft} right={vuRight} label="Master" />
        </aside>
      </main>
    </div>
  );
}
