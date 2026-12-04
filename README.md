# OmniMR

Lightweight multitrack montage editor for short radio reportages.

**v1 montage core (this branch):** import common audio into a media bin, place clips on tracks with waveforms, cut/split/move/delete, per-clip gain + edge fades (crossfade when overlapping), and real mix playback with track mute/solo/level/pan. Markers and punch-in remain stubs. Track FX / export / project save come later.

## Stack

- **Desktop shell:** [Tauri 2](https://v2.tauri.app/)
- **Audio:** Web Audio mixer in the UI + Rust envelope/peaks engine (`src-tauri/src/audio/`) for analysis and future export
- **Frontend:** React + TypeScript + Vite (`src/`)

## Prerequisites

### macOS (primary target)

1. [Xcode Command Line Tools](https://developer.apple.com/xcode/)
2. [Rust](https://www.rust-lang.org/tools/install) (`rustup`)
3. [Node.js](https://nodejs.org/) 20+ (npm included)

### Windows (same codebase)

1. [Microsoft C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) (Desktop development with C++)
2. [WebView2](https://developer.microsoft.com/microsoft-edge/webview2/) (usually present on Windows 10/11)
3. [Rust](https://www.rust-lang.org/tools/install) (`rustup`)
4. [Node.js](https://nodejs.org/) 20+

See Tauri’s full guide: [Prerequisites](https://v2.tauri.app/start/prerequisites/).

## Run (development)

```bash
npm install
npm run tauri dev
```

Frontend-only preview (browser; full montage editing + Web Audio playback):

```bash
npm install
npm run dev
```

## Build

```bash
npm install
npm run build          # frontend typecheck + Vite
npm run tauri build   # native bundle
```

Rust audio unit tests:

```bash
cd src-tauri && cargo test
```

## Project layout

```text
src/                 React UI + Web Audio mixer / import / edit ops
src/audio/           Import, waveform peaks, montage mixer
src-tauri/           Tauri host + Rust envelope/peaks engine
src-tauri/src/audio/ Fade/gain/crossfade math + peak extraction
public/              Static assets (wordmark favicon)
```

## What works vs stubbed

| Feature | Status |
|---------|--------|
| Import WAV/AIFF/MP3/M4A (host decoder) | Working (native dialog on Tauri; HTML fallback) |
| Place media → track, waveforms | Working (pointer-drag / Place / double-click / auto-place on Import; HTML5 DnD unreliable on Mac WKWebView) |
| Drop files onto tracks / bin | Working |
| Mic record onto armed track (R + Rec) | Working (basic punch-in) |
| Cut / split / move / delete / copy / paste | Working |
| Per-clip gain + fade handles | Working |
| Overlap crossfade via fades | Working (both clips audible in overlap) |
| Mix playback + mute/solo/level/pan | Working |
| Horizontal zoom (slider / Fit / 1m / Ctrl+wheel) | Working |
| Master VU from analyser | Working |
| Markers / punch-in / record arm | UI stub only |
| Track EQ/comp/de-esser, export, project save | Not yet |
