// Web Audio API - LOUD powerful sounds for gym/calisthenics
// Works on iOS and Android

let audioContext: AudioContext | null = null;
let masterCompressor: DynamicsCompressorNode | null = null;
let masterGain: GainNode | null = null;

function getAudioContext(): AudioContext {
  if (!audioContext) {
    audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (audioContext.state === 'suspended') {
    audioContext.resume();
  }
  return audioContext;
}

function getMasterChain(ctx: AudioContext): AudioNode {
  if (!masterCompressor || !masterGain) {
    // Master gain - cranked up
    masterGain = ctx.createGain();
    masterGain.gain.value = 3.0; // Boost everything 3x

    // Compressor to maximize loudness without clipping
    masterCompressor = ctx.createDynamicsCompressor();
    masterCompressor.threshold.value = -10;
    masterCompressor.knee.value = 3;
    masterCompressor.ratio.value = 4;
    masterCompressor.attack.value = 0.002;
    masterCompressor.release.value = 0.1;

    // Limiter to prevent distortion at max volume
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -2;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.001;
    limiter.release.value = 0.01;

    masterGain.connect(masterCompressor);
    masterCompressor.connect(limiter);
    limiter.connect(ctx.destination);
  }
  return masterGain!;
}

// Create a waveshaper for warmth/saturation
function createSaturator(ctx: AudioContext): WaveShaperNode {
  const shaper = ctx.createWaveShaper();
  const samples = 44100;
  const curve = new Float32Array(samples);
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    // Soft clipping - adds harmonics and perceived loudness
    curve[i] = (Math.PI + 3.5) * x / (Math.PI + 3.5 * Math.abs(x));
  }
  shaper.curve = curve;
  shaper.oversample = '4x';
  return shaper;
}

// Must be called from a user gesture to unlock audio on iOS
export function unlockAudio() {
  const ctx = getAudioContext();
  getMasterChain(ctx);
  const buffer = ctx.createBuffer(1, 1, 22050);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(ctx.destination);
  source.start(0);
}

// ============================================
// HIGH-PITCHED POWERFUL BELL for UP movement
// ============================================
export function playUpSound() {
  const ctx = getAudioContext();
  const master = getMasterChain(ctx);
  const now = ctx.currentTime;
  const saturator = createSaturator(ctx);
  saturator.connect(master);

  // Layer 1: Fundamental bell strike - LOUD
  const osc1 = ctx.createOscillator();
  const gain1 = ctx.createGain();
  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(1400, now);
  osc1.frequency.exponentialRampToValueAtTime(1200, now + 0.08);
  gain1.gain.setValueAtTime(1.0, now);
  gain1.gain.setValueAtTime(0.9, now + 0.05);
  gain1.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
  osc1.connect(gain1);
  gain1.connect(saturator);
  osc1.start(now);
  osc1.stop(now + 0.5);

  // Layer 2: Bright overtone
  const osc2 = ctx.createOscillator();
  const gain2 = ctx.createGain();
  osc2.type = 'sine';
  osc2.frequency.setValueAtTime(2800, now);
  osc2.frequency.exponentialRampToValueAtTime(2400, now + 0.06);
  gain2.gain.setValueAtTime(0.6, now);
  gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.35);
  osc2.connect(gain2);
  gain2.connect(saturator);
  osc2.start(now);
  osc2.stop(now + 0.35);

  // Layer 3: Third harmonic for brightness
  const osc3 = ctx.createOscillator();
  const gain3 = ctx.createGain();
  osc3.type = 'sine';
  osc3.frequency.setValueAtTime(4200, now);
  gain3.gain.setValueAtTime(0.35, now);
  gain3.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
  osc3.connect(gain3);
  gain3.connect(saturator);
  osc3.start(now);
  osc3.stop(now + 0.2);

  // Layer 4: Square wave attack for "crack" / punch
  const osc4 = ctx.createOscillator();
  const gain4 = ctx.createGain();
  osc4.type = 'square';
  osc4.frequency.setValueAtTime(1400, now);
  gain4.gain.setValueAtTime(0.5, now);
  gain4.gain.exponentialRampToValueAtTime(0.01, now + 0.04);
  osc4.connect(gain4);
  gain4.connect(saturator);
  osc4.start(now);
  osc4.stop(now + 0.05);

  // Layer 5: Sub-bass thump for physical impact
  const osc5 = ctx.createOscillator();
  const gain5 = ctx.createGain();
  osc5.type = 'sine';
  osc5.frequency.setValueAtTime(200, now);
  osc5.frequency.exponentialRampToValueAtTime(80, now + 0.1);
  gain5.gain.setValueAtTime(0.8, now);
  gain5.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
  osc5.connect(gain5);
  gain5.connect(saturator);
  osc5.start(now);
  osc5.stop(now + 0.15);

  // Noise burst for click/transient
  const noiseLength = ctx.sampleRate * 0.03;
  const noiseBuffer = ctx.createBuffer(1, noiseLength, ctx.sampleRate);
  const noiseData = noiseBuffer.getChannelData(0);
  for (let i = 0; i < noiseLength; i++) {
    noiseData[i] = (Math.random() * 2 - 1) * 0.8;
  }
  const noiseSource = ctx.createBufferSource();
  noiseSource.buffer = noiseBuffer;
  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.5, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.03);

  // Bandpass filter on noise for metallic quality
  const noiseBP = ctx.createBiquadFilter();
  noiseBP.type = 'bandpass';
  noiseBP.frequency.value = 4000;
  noiseBP.Q.value = 2;

  noiseSource.connect(noiseBP);
  noiseBP.connect(noiseGain);
  noiseGain.connect(saturator);
  noiseSource.start(now);
  noiseSource.stop(now + 0.03);
}

// ============================================
// LOWER POWERFUL BELL for DOWN movement
// ============================================
export function playDownSound() {
  const ctx = getAudioContext();
  const master = getMasterChain(ctx);
  const now = ctx.currentTime;
  const saturator = createSaturator(ctx);
  saturator.connect(master);

  // Layer 1: Deep fundamental
  const osc1 = ctx.createOscillator();
  const gain1 = ctx.createGain();
  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(900, now);
  osc1.frequency.exponentialRampToValueAtTime(700, now + 0.1);
  gain1.gain.setValueAtTime(1.0, now);
  gain1.gain.setValueAtTime(0.85, now + 0.06);
  gain1.gain.exponentialRampToValueAtTime(0.01, now + 0.55);
  osc1.connect(gain1);
  gain1.connect(saturator);
  osc1.start(now);
  osc1.stop(now + 0.55);

  // Layer 2: Mid harmonic
  const osc2 = ctx.createOscillator();
  const gain2 = ctx.createGain();
  osc2.type = 'sine';
  osc2.frequency.setValueAtTime(1800, now);
  osc2.frequency.exponentialRampToValueAtTime(1400, now + 0.08);
  gain2.gain.setValueAtTime(0.55, now);
  gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
  osc2.connect(gain2);
  gain2.connect(saturator);
  osc2.start(now);
  osc2.stop(now + 0.4);

  // Layer 3: High overtone
  const osc3 = ctx.createOscillator();
  const gain3 = ctx.createGain();
  osc3.type = 'sine';
  osc3.frequency.setValueAtTime(2700, now);
  gain3.gain.setValueAtTime(0.3, now);
  gain3.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
  osc3.connect(gain3);
  gain3.connect(saturator);
  osc3.start(now);
  osc3.stop(now + 0.25);

  // Layer 4: Square wave attack for punch
  const osc4 = ctx.createOscillator();
  const gain4 = ctx.createGain();
  osc4.type = 'square';
  osc4.frequency.setValueAtTime(900, now);
  gain4.gain.setValueAtTime(0.45, now);
  gain4.gain.exponentialRampToValueAtTime(0.01, now + 0.04);
  osc4.connect(gain4);
  gain4.connect(saturator);
  osc4.start(now);
  osc4.stop(now + 0.05);

  // Layer 5: Sub-bass thump
  const osc5 = ctx.createOscillator();
  const gain5 = ctx.createGain();
  osc5.type = 'sine';
  osc5.frequency.setValueAtTime(150, now);
  osc5.frequency.exponentialRampToValueAtTime(60, now + 0.12);
  gain5.gain.setValueAtTime(0.9, now);
  gain5.gain.exponentialRampToValueAtTime(0.01, now + 0.18);
  osc5.connect(gain5);
  gain5.connect(saturator);
  osc5.start(now);
  osc5.stop(now + 0.18);

  // Noise burst transient
  const noiseLength = ctx.sampleRate * 0.025;
  const noiseBuffer = ctx.createBuffer(1, noiseLength, ctx.sampleRate);
  const noiseData = noiseBuffer.getChannelData(0);
  for (let i = 0; i < noiseLength; i++) {
    noiseData[i] = (Math.random() * 2 - 1) * 0.7;
  }
  const noiseSource = ctx.createBufferSource();
  noiseSource.buffer = noiseBuffer;
  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.4, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.025);

  const noiseBP = ctx.createBiquadFilter();
  noiseBP.type = 'bandpass';
  noiseBP.frequency.value = 2500;
  noiseBP.Q.value = 2;

  noiseSource.connect(noiseBP);
  noiseBP.connect(noiseGain);
  noiseGain.connect(saturator);
  noiseSource.start(now);
  noiseSource.stop(now + 0.025);
}

// ============================================
// STOP sound - powerful descending tone
// ============================================
export function playStopSound() {
  const ctx = getAudioContext();
  const master = getMasterChain(ctx);
  const now = ctx.currentTime;

  // Triple descending tones
  for (let i = 0; i < 3; i++) {
    const t = now + i * 0.12;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(600 - i * 150, t);
    osc.frequency.exponentialRampToValueAtTime(300 - i * 80, t + 0.1);
    gain.gain.setValueAtTime(0.7, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.15);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t);
    osc.stop(t + 0.15);
  }

  // Final deep boom
  const boom = ctx.createOscillator();
  const boomGain = ctx.createGain();
  boom.type = 'sine';
  boom.frequency.setValueAtTime(120, now + 0.36);
  boom.frequency.exponentialRampToValueAtTime(40, now + 0.7);
  boomGain.gain.setValueAtTime(1.0, now + 0.36);
  boomGain.gain.exponentialRampToValueAtTime(0.01, now + 0.7);
  boom.connect(boomGain);
  boomGain.connect(master);
  boom.start(now + 0.36);
  boom.stop(now + 0.7);
}

// ============================================
// COUNTDOWN BEEP - for 3-2-1 countdown
// ============================================
export function playCountdownBeep(isLast: boolean = false) {
  const ctx = getAudioContext();
  const master = getMasterChain(ctx);
  const now = ctx.currentTime;

  const freq = isLast ? 1600 : 1000;
  const duration = isLast ? 0.4 : 0.15;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.9, now);
  gain.gain.setValueAtTime(0.9, now + duration * 0.7);
  gain.gain.exponentialRampToValueAtTime(0.01, now + duration);
  osc.connect(gain);
  gain.connect(master);
  osc.start(now);
  osc.stop(now + duration);

  if (isLast) {
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, now);
    gain2.gain.setValueAtTime(0.5, now);
    gain2.gain.exponentialRampToValueAtTime(0.01, now + duration);
    osc2.connect(gain2);
    gain2.connect(master);
    osc2.start(now);
    osc2.stop(now + duration);
  }
}
