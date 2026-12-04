//! Waveform peak envelope extraction from interleaved PCM.

/// Downsample mono (or already-downmixed) samples into `peak_count` peaks in 0…1.
pub fn extract_peaks(samples: &[f32], peak_count: usize) -> Vec<f32> {
    if samples.is_empty() || peak_count == 0 {
        return Vec::new();
    }
    let block = (samples.len() / peak_count).max(1);
    let mut peaks = Vec::with_capacity(peak_count);
    for i in 0..peak_count {
        let start = i * block;
        if start >= samples.len() {
            peaks.push(0.0);
            continue;
        }
        let end = (start + block).min(samples.len());
        let mut peak = 0.0f32;
        for &s in &samples[start..end] {
            let v = s.abs();
            if v > peak {
                peak = v;
            }
        }
        peaks.push(peak.clamp(0.0, 1.0));
    }
    peaks
}

/// Downmix interleaved stereo (or N-channel) to mono max-abs, then extract peaks.
pub fn extract_peaks_interleaved(
    interleaved: &[f32],
    channels: usize,
    peak_count: usize,
) -> Vec<f32> {
    if channels == 0 {
        return Vec::new();
    }
    if channels == 1 {
        return extract_peaks(interleaved, peak_count);
    }
    let frames = interleaved.len() / channels;
    let mut mono = Vec::with_capacity(frames);
    for f in 0..frames {
        let mut peak = 0.0f32;
        for ch in 0..channels {
            let v = interleaved[f * channels + ch].abs();
            if v > peak {
                peak = v;
            }
        }
        mono.push(peak);
    }
    extract_peaks(&mono, peak_count)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn peaks_find_spike() {
        let mut samples = vec![0.0f32; 1000];
        samples[500] = 0.9;
        let peaks = extract_peaks(&samples, 10);
        assert_eq!(peaks.len(), 10);
        assert!(peaks.iter().cloned().fold(0.0f32, f32::max) >= 0.89);
    }
}
