/**
 * Procedural Web Audio synthesizer for original, royalty-free Cozy Corner ambient soundscapes.
 * Avoids external copyrighted audio files and gracefully degrades when Web Audio is unavailable.
 */

let audioCtx = null;
let activeSource = null;
let masterGain = null;

function createNoiseBuffer(ctx, color = 'white') {
  const bufferSize = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const output = buffer.getChannelData(0);
  let lastOut = 0;

  for (let i = 0; i < bufferSize; i += 1) {
    const white = Math.random() * 2 - 1;
    if (color === 'brown') {
      output[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = output[i];
      output[i] *= 2.5;
    } else {
      output[i] = white * 0.4;
    }
  }
  return buffer;
}

export function stopAmbientSound() {
  try {
    if (activeSource) {
      activeSource.stop();
      activeSource.disconnect();
      activeSource = null;
    }
    if (masterGain) {
      masterGain.disconnect();
      masterGain = null;
    }
  } catch {
    activeSource = null;
    masterGain = null;
  }
}

export function updateAmbientMute(muted, volume = 0.2) {
  if (masterGain && audioCtx) {
    masterGain.gain.setValueAtTime(muted ? 0 : volume, audioCtx.currentTime);
  }
}

export function startAmbientSound(soundKey, { muted = false, volume = 0.2 } = {}) {
  stopAmbientSound();
  if (!soundKey || soundKey === 'none' || typeof window === 'undefined') {
    return;
  }

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) {
    return;
  }

  try {
    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }

    const noiseColor = soundKey === 'library_hearth' ? 'brown' : 'white';
    const source = audioCtx.createBufferSource();
    source.buffer = createNoiseBuffer(audioCtx, noiseColor);
    source.loop = true;

    const filter = audioCtx.createBiquadFilter();
    filter.type = soundKey === 'forest_wind' ? 'bandpass' : 'lowpass';
    filter.frequency.value =
      soundKey === 'library_hearth' ? 320 : soundKey === 'forest_wind' ? 620 : 1100;

    const gain = audioCtx.createGain();
    gain.gain.value = muted ? 0 : volume;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    source.start();

    activeSource = source;
    masterGain = gain;
  } catch {
    stopAmbientSound();
  }
}
