/** Holds decoded AudioBuffers outside React state (large binary data). */
const buffers = new Map<string, AudioBuffer>();

export function setMediaBuffer(mediaId: string, buffer: AudioBuffer): void {
  buffers.set(mediaId, buffer);
}

export function getMediaBuffer(mediaId: string): AudioBuffer | undefined {
  return buffers.get(mediaId);
}

export function hasMediaBuffer(mediaId: string): boolean {
  return buffers.has(mediaId);
}

export function clearMediaBuffers(): void {
  buffers.clear();
}
