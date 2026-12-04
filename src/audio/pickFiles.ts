import { fileFromBytes, isSupportedAudioFile } from "./importAudio";

function basename(path: string): string {
  const parts = path.split(/[/\\]/);
  return parts[parts.length - 1] || path;
}

/**
 * Prefer Tauri native dialog + fs read on desktop (reliable for MP3 on Mac).
 * Falls back to null so the caller can open the HTML file input.
 */
export async function pickAudioFilesNative(): Promise<File[] | null> {
  try {
    const { open } = await import("@tauri-apps/plugin-dialog");
    const { readFile } = await import("@tauri-apps/plugin-fs");

    const selected = await open({
      multiple: true,
      title: "Import audio",
      filters: [
        {
          name: "Audio",
          extensions: ["wav", "wave", "aiff", "aif", "mp3", "m4a", "aac", "ogg", "flac"],
        },
      ],
    });

    if (selected === null) return [];
    const paths = Array.isArray(selected) ? selected : [selected];
    const files: File[] = [];

    for (const path of paths) {
      const name = basename(path);
      if (!isSupportedAudioFile(name)) continue;
      const bytes = await readFile(path);
      files.push(fileFromBytes(bytes, name));
    }

    return files;
  } catch {
    // Not running under Tauri, or plugins unavailable.
    return null;
  }
}
