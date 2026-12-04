# OmniMR

Lightweight multitrack montage editor for short radio reportages.

This repository currently contains the **v1 desktop shell**: a Tauri 2 + Rust backend with a React/TypeScript frontend. The UI is a mid-tone audio-editor shell with OmniMR branding: left media bin, edit toolbar, transport + hundredths timecode, stereo VU meters, 4-track timeline lanes, and a right effects panel placeholder. Audio engine, import, effects DSP, and export are intentionally not implemented yet.

## Stack

- **Desktop shell:** [Tauri 2](https://v2.tauri.app/)
- **Backend:** Rust (`src-tauri/`)
- **Frontend:** React + TypeScript + Vite (`src/`)

## Prerequisites

### macOS (primary target)

1. [Xcode Command Line Tools](https://developer.apple.com/xcode/)
2. [Rust](https://www.rust-lang.org/tools/install) (`rustup`)
3. [Node.js](https://nodejs.org/) 20+ (npm included)

```bash
xcode-select --install
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
# install Node via https://nodejs.org/ or your preferred version manager
```

### Windows (same codebase)

1. [Microsoft C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) (Desktop development with C++)
2. [WebView2](https://developer.microsoft.com/microsoft-edge/webview2/) (usually present on Windows 10/11)
3. [Rust](https://www.rust-lang.org/tools/install) (`rustup`)
4. [Node.js](https://nodejs.org/) 20+

See Tauri’s full guide: [Prerequisites](https://v2.tauri.app/start/prerequisites/).

## Run (development)

From the repo root:

```bash
npm install
npm run tauri dev
```

This opens the **OmniMR** desktop window with the scaffold UI.

Frontend-only preview (browser, no native window chrome):

```bash
npm install
npm run dev
```

## Build

```bash
npm install
npm run tauri build
```

Artifacts land under `src-tauri/target/release/bundle/` (platform-specific installers/app bundles).

## Project layout

```text
src/                 React UI (media bin, edit toolbar, timeline, VU, effects)
src-tauri/           Tauri/Rust desktop host
public/              Static assets (wordmark favicon)
```

## Scope note

v1 product scope lives outside this repo in project docs. This scaffold covers build-order step 1 only: desktop shell + empty 4-track timeline + transport.
