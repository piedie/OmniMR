//! Per-clip gain + edge fades; overlap crossfade gain curves.

/// Convert decibels to linear amplitude. ≤ −60 dB → silence.
pub fn db_to_gain(db: f32) -> f32 {
    if db <= -60.0 {
        0.0
    } else {
        10f32.powf(db / 20.0)
    }
}

/// Linear fade-in factor 0…1 for a sample at `local_ms` into a clip.
pub fn fade_in_factor(local_ms: f32, fade_in_ms: f32) -> f32 {
    if fade_in_ms <= 0.0 {
        return 1.0;
    }
    (local_ms / fade_in_ms).clamp(0.0, 1.0)
}

/// Linear fade-out factor 0…1 for a sample at `local_ms` with clip duration `duration_ms`.
pub fn fade_out_factor(local_ms: f32, duration_ms: f32, fade_out_ms: f32) -> f32 {
    if fade_out_ms <= 0.0 {
        return 1.0;
    }
    let start = duration_ms - fade_out_ms;
    if local_ms <= start {
        1.0
    } else {
        (1.0 - (local_ms - start) / fade_out_ms).clamp(0.0, 1.0)
    }
}

/// Combined clip amplitude at a local time (gain × fades).
pub fn clip_amplitude(
    local_ms: f32,
    duration_ms: f32,
    gain_db: f32,
    fade_in_ms: f32,
    fade_out_ms: f32,
) -> f32 {
    let g = db_to_gain(gain_db);
    let fi = fade_in_factor(local_ms, fade_in_ms);
    let fo = fade_out_factor(local_ms, duration_ms, fade_out_ms);
    g * fi * fo
}

/// Equal-power-ish crossfade weights for an overlap of `overlap_ms`.
/// `t` is 0 at the start of the overlap and 1 at the end.
pub fn crossfade_weights(t: f32) -> (f32, f32) {
    let t = t.clamp(0.0, 1.0);
    let a = (1.0 - t).sqrt();
    let b = t.sqrt();
    (a, b)
}

/// Overlap length in ms between two clips on the same track (0 if none / gap).
pub fn overlap_ms(a_start: f32, a_dur: f32, b_start: f32, b_dur: f32) -> f32 {
    let a_end = a_start + a_dur;
    let b_end = b_start + b_dur;
    let start = a_start.max(b_start);
    let end = a_end.min(b_end);
    (end - start).max(0.0)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn unity_gain_at_zero_db() {
        assert!((db_to_gain(0.0) - 1.0).abs() < 1e-5);
    }

    #[test]
    fn silence_at_minus_60() {
        assert_eq!(db_to_gain(-60.0), 0.0);
    }

    #[test]
    fn fade_in_ramps() {
        assert!((fade_in_factor(0.0, 100.0) - 0.0).abs() < 1e-6);
        assert!((fade_in_factor(50.0, 100.0) - 0.5).abs() < 1e-6);
        assert!((fade_in_factor(100.0, 100.0) - 1.0).abs() < 1e-6);
    }

    #[test]
    fn crossfade_sums_energy() {
        let (a, b) = crossfade_weights(0.5);
        assert!((a * a + b * b - 1.0).abs() < 1e-5);
    }

    #[test]
    fn overlap_detects() {
        assert!((overlap_ms(0.0, 1000.0, 800.0, 1000.0) - 200.0).abs() < 1e-3);
        assert_eq!(overlap_ms(0.0, 500.0, 600.0, 100.0), 0.0);
    }
}
