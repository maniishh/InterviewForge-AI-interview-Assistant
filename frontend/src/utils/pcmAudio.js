export const downsampleFloat32ToInt16 = (float32Buffer, inputRate, targetRate = 16000) => {
  if (!float32Buffer || float32Buffer.length === 0) {
    return new Int16Array(0);
  }

  let samples = float32Buffer;
  if (inputRate && inputRate !== targetRate && inputRate > targetRate) {
    const ratio = inputRate / targetRate;
    const newLength = Math.max(1, Math.round(float32Buffer.length / ratio));
    samples = new Float32Array(newLength);
    for (let i = 0; i < newLength; i++) {
      const srcIdx = i * ratio;
      const low = Math.floor(srcIdx);
      const high = Math.min(low + 1, float32Buffer.length - 1);
      const frac = srcIdx - low;
      samples[i] = float32Buffer[low] * (1 - frac) + float32Buffer[high] * frac;
    }
  }

  const int16 = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    int16[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }
  return int16;
};

export const int16ToBase64 = (int16Array) => {
  const bytes = new Uint8Array(
    int16Array.buffer,
    int16Array.byteOffset,
    int16Array.byteLength
  );
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
};

export const base64ToFloat32Pcm = (base64Str) => {
  const binary = atob(base64Str);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const int16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i++) {
    float32[i] = int16[i] / 32768.0;
  }
  return float32;
};
