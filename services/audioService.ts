
// Procedural Audio Service for SFX

let audioCtx: AudioContext | null = null;

const getCtx = () => {
  if (!audioCtx) {
    const AudioContextClass = (window as any).AudioContext || (window as any).webkitAudioContext;
    audioCtx = new AudioContextClass();
  }
  return audioCtx;
};

export const resumeAudioContext = () => {
    const ctx = getCtx();
    if (ctx && ctx.state === 'suspended') {
        ctx.resume();
    }
}

export const playCoinSfx = () => {
  const ctx = getCtx();
  if (!ctx) return;
  
  const t = ctx.currentTime;
  
  // Oscillator 1: High Sine (Sparkle)
  const osc1 = ctx.createOscillator();
  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(1200, t);
  osc1.frequency.linearRampToValueAtTime(1800, t + 0.1);
  
  const gain1 = ctx.createGain();
  gain1.gain.setValueAtTime(0.1, t);
  gain1.gain.exponentialRampToValueAtTime(0.01, t + 0.1);
  
  osc1.connect(gain1);
  gain1.connect(ctx.destination);
  osc1.start(t);
  osc1.stop(t + 0.1);
  
  // Oscillator 2: Square (Retro coin feel)
  const osc2 = ctx.createOscillator();
  osc2.type = 'square';
  osc2.frequency.setValueAtTime(1800, t + 0.05);
  osc2.frequency.linearRampToValueAtTime(2400, t + 0.15);
  
  const gain2 = ctx.createGain();
  gain2.gain.setValueAtTime(0.05, t + 0.05);
  gain2.gain.exponentialRampToValueAtTime(0.01, t + 0.15);

  osc2.connect(gain2);
  gain2.connect(ctx.destination);
  osc2.start(t + 0.05);
  osc2.stop(t + 0.15);
};

export const playCrashSfx = () => {
  const ctx = getCtx();
  if (!ctx) return;

  const t = ctx.currentTime;
  const duration = 0.5;

  // Noise Buffer for impact
  const bufferSize = ctx.sampleRate * duration;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(3000, t);
  filter.frequency.exponentialRampToValueAtTime(100, t + duration);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.4, t);
  gain.gain.exponentialRampToValueAtTime(0.01, t + duration);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start(t);
  
  // Low Thud
  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(100, t);
  osc.frequency.exponentialRampToValueAtTime(10, t + 0.3);
  
  const oscGain = ctx.createGain();
  oscGain.gain.setValueAtTime(0.4, t);
  oscGain.gain.exponentialRampToValueAtTime(0.01, t + 0.3);
  
  osc.connect(oscGain);
  oscGain.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.3);
};

export const playStartSfx = () => {
    const ctx = getCtx();
    if (!ctx) return;
    
    resumeAudioContext();

    const t = ctx.currentTime;
    // C Major 7 Arpeggio fast (C5, E5, G5, B5, C6)
    const freqs = [523.25, 659.25, 783.99, 987.77, 1046.50]; 
    
    freqs.forEach((f, i) => {
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t + i * 0.08);
        
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0, t + i * 0.08);
        gain.gain.linearRampToValueAtTime(0.15, t + i * 0.08 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.01, t + i * 0.08 + 0.4);
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t + i * 0.08);
        osc.stop(t + i * 0.08 + 0.4);
    });
};

export const playSwipeSfx = () => {
    const ctx = getCtx();
    if (!ctx) return;
    
    const t = ctx.currentTime;
    
    const osc = ctx.createOscillator();
    osc.type = 'sine'; // Smooth whoosh
    osc.frequency.setValueAtTime(200, t);
    osc.frequency.exponentialRampToValueAtTime(600, t + 0.15);
    
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.05, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.15);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.15);
};

export const playInvincibilityHitSfx = () => {
     const ctx = getCtx();
    if (!ctx) return;
    
    const t = ctx.currentTime;
    
    // 1. Noise Burst (The Smash - more crunchy than the crash sfx)
    const bufferSize = ctx.sampleRate * 0.3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
       // Harsh noise
       data[i] = (Math.random() * 2 - 1) * 0.8;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    
    // Bandpass filter to make it sound like "crunching" material
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.Q.value = 1;
    noiseFilter.frequency.setValueAtTime(800, t);
    noiseFilter.frequency.exponentialRampToValueAtTime(100, t + 0.2);
    
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.5, t);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, t + 0.2);
    
    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(t);

    // 2. Debris (Discordant Square waves)
    // Create a few random tones to simulate pieces flying off
    [1, 2, 3].forEach(() => {
        const osc = ctx.createOscillator();
        osc.type = 'square';
        // Random discordant frequencies to sound like broken machinery
        const freq = 200 + Math.random() * 600; 
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.5, t + 0.15);
        
        const oscGain = ctx.createGain();
        oscGain.gain.setValueAtTime(0.05, t);
        oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
        
        osc.connect(oscGain);
        oscGain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.15);
    });
}
