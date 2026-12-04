//! OmniMR audio helpers (fade/gain/crossfade math + peak extraction).
//! Realtime mix playback currently runs in the WebView via Web Audio;
//! these routines are the shared engine core for offline analysis and
//! future native mixdown / export.

pub mod envelope;
pub mod peaks;

use serde::Serialize;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EngineInfo {
    pub name: String,
    pub version: String,
    pub sample_rate_default: u32,
    pub supports_realtime_native: bool,
    pub notes: String,
}

pub fn engine_info() -> EngineInfo {
    EngineInfo {
        name: "omnimr-audio".into(),
        version: env!("CARGO_PKG_VERSION").into(),
        sample_rate_default: 48_000,
        supports_realtime_native: false,
        notes: "Realtime mix uses Web Audio in the UI; Rust owns envelope/peaks/mix math for analysis and future export.".into(),
    }
}
