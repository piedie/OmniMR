mod audio;

use audio::envelope::{clip_amplitude, crossfade_weights, db_to_gain, overlap_ms};
use audio::peaks::extract_peaks_interleaved;
use audio::{engine_info, EngineInfo};
use serde::Serialize;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct PeaksResult {
    peaks: Vec<f32>,
    peak_count: usize,
}

#[tauri::command]
fn get_audio_engine_info() -> EngineInfo {
    engine_info()
}

#[tauri::command]
fn audio_db_to_gain(db: f32) -> f32 {
    db_to_gain(db)
}

#[tauri::command]
fn audio_clip_amplitude(
    local_ms: f32,
    duration_ms: f32,
    gain_db: f32,
    fade_in_ms: f32,
    fade_out_ms: f32,
) -> f32 {
    clip_amplitude(local_ms, duration_ms, gain_db, fade_in_ms, fade_out_ms)
}

#[tauri::command]
fn audio_crossfade_weights(t: f32) -> (f32, f32) {
    crossfade_weights(t)
}

#[tauri::command]
fn audio_overlap_ms(a_start: f32, a_dur: f32, b_start: f32, b_dur: f32) -> f32 {
    overlap_ms(a_start, a_dur, b_start, b_dur)
}

/// Compute waveform peaks from interleaved PCM float samples (e.g. from the UI).
#[tauri::command]
fn audio_compute_peaks(samples: Vec<f32>, channels: usize, peak_count: usize) -> PeaksResult {
    let count = peak_count.clamp(16, 2048);
    let ch = channels.max(1);
    let peaks = extract_peaks_interleaved(&samples, ch, count);
    PeaksResult {
        peak_count: peaks.len(),
        peaks,
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![
            get_audio_engine_info,
            audio_db_to_gain,
            audio_clip_amplitude,
            audio_crossfade_weights,
            audio_overlap_ms,
            audio_compute_peaks,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
