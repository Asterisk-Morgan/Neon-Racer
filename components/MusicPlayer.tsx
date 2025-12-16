import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Volume2, VolumeX, Disc } from 'lucide-react';

// --- Web Audio API Synth Logic ---

class VaporwaveSynth {
  ctx: AudioContext | null = null;
  masterGain: GainNode | null = null;
  isPlaying: boolean = false;
  nextNoteTime: number = 0;
  timerID: number | null = null;
  beat: number = 0;
  
  // Progression: Cm9 | Gm9 | Fm9 | Bb13
  chordProgression = [
    [36, 48, 51, 55, 58], // Cm9 (C2, C3, Eb3, G3, Bb3)
    [31, 43, 46, 50, 53], // Gm9 (G1, G2, Bb2, D3, F3)
    [29, 41, 44, 48, 51], // Fm9 (F1, F2, Ab2, C3, Eb3)
    [34, 46, 50, 53, 56], // Bb7 (Bb1, Bb2, D3, F3, Ab3)
  ];

  constructor() {
    const AudioContextClass = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (AudioContextClass) {
      this.ctx = new AudioContextClass();
    }
  }

  setVolume(val: number) {
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(val, this.ctx!.currentTime, 0.1);
    }
  }

  start() {
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    this.isPlaying = true;
    this.masterGain = this.ctx.createGain();
    this.masterGain.connect(this.ctx.destination);
    this.nextNoteTime = this.ctx.currentTime + 0.1;
    this.scheduler();
  }

  stop() {
    this.isPlaying = false;
    if (this.timerID) window.clearTimeout(this.timerID);
    // Disconnect master to silence everything immediately
    if (this.masterGain) {
       this.masterGain.gain.setTargetAtTime(0, this.ctx!.currentTime, 0.1);
       setTimeout(() => this.masterGain?.disconnect(), 200);
    }
  }

  scheduler() {
    if (!this.ctx || !this.isPlaying) return;

    // While there are notes that will need to play before the next interval,
    // schedule them and advance the pointer.
    while (this.nextNoteTime < this.ctx.currentTime + 0.1) {
      this.scheduleNote(this.beat, this.nextNoteTime);
      this.nextNote();
    }
    this.timerID = window.setTimeout(this.scheduler.bind(this), 25);
  }

  nextNote() {
    const secondsPerBeat = 60.0 / 85.0; // 85 BPM
    this.nextNoteTime += 0.25 * secondsPerBeat; // 16th notes
    this.beat = (this.beat + 1) % 64; // 4 bars of 16th notes
  }

  scheduleNote(beatNumber: number, time: number) {
    if (!this.ctx || !this.masterGain) return;

    // 1. KICK (On beats 0, 8, 16...) - Every quarter note, sometimes skip
    if (beatNumber % 4 === 0) {
       this.playKick(time);
    }

    // 2. SNARE (On beats 4, 12...) - Backbeat
    if (beatNumber % 8 === 4) {
       this.playSnare(time);
    }

    // 3. HI-HAT (Every 16th note, louder on 8ths)
    if (beatNumber % 2 === 0) {
       this.playHiHat(time, beatNumber % 4 === 0 ? 0.05 : 0.02);
    }

    // 4. CHORDS / PADS (Change every 16 beats = 1 bar)
    if (beatNumber % 16 === 0) {
       const chordIndex = Math.floor(beatNumber / 16) % 4;
       this.playChord(this.chordProgression[chordIndex], time, 16 * (60/85) * 0.25);
    }

    // 5. BASS (Offbeat 8ths)
    if (beatNumber % 4 === 2) {
       const chordIndex = Math.floor(beatNumber / 16) % 4;
       const rootNote = this.chordProgression[chordIndex][0];
       this.playBass(rootNote, time, 0.2);
    }
  }

  // --- Instruments ---

  playKick(time: number) {
    const osc = this.ctx!.createOscillator();
    const gain = this.ctx!.createGain();
    
    osc.connect(gain);
    gain.connect(this.masterGain!);

    osc.frequency.setValueAtTime(150, time);
    osc.frequency.exponentialRampToValueAtTime(0.01, time + 0.5);

    gain.gain.setValueAtTime(0.8, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.5);

    osc.start(time);
    osc.stop(time + 0.5);
  }

  playSnare(time: number) {
     // White Noise Buffer
     const bufferSize = this.ctx!.sampleRate * 0.5; // 0.5 sec
     const buffer = this.ctx!.createBuffer(1, bufferSize, this.ctx!.sampleRate);
     const data = buffer.getChannelData(0);
     for (let i = 0; i < bufferSize; i++) {
       data[i] = Math.random() * 2 - 1;
     }

     const noise = this.ctx!.createBufferSource();
     noise.buffer = buffer;
     const noiseFilter = this.ctx!.createBiquadFilter();
     noiseFilter.type = 'highpass';
     noiseFilter.frequency.value = 1000;
     
     const noiseGain = this.ctx!.createGain();
     noise.connect(noiseFilter);
     noiseFilter.connect(noiseGain);
     noiseGain.connect(this.masterGain!);

     noiseGain.gain.setValueAtTime(0.4, time);
     noiseGain.gain.exponentialRampToValueAtTime(0.01, time + 0.2);
     
     noise.start(time);
     noise.stop(time + 0.2);
     
     // Tonal "pop" for body
     const osc = this.ctx!.createOscillator();
     osc.type = 'triangle';
     const oscGain = this.ctx!.createGain();
     osc.connect(oscGain);
     oscGain.connect(this.masterGain!);
     
     osc.frequency.setValueAtTime(200, time);
     oscGain.gain.setValueAtTime(0.2, time);
     oscGain.gain.exponentialRampToValueAtTime(0.01, time + 0.1);
     osc.start(time);
     osc.stop(time + 0.1);
  }

  playHiHat(time: number, vol: number) {
     const bufferSize = this.ctx!.sampleRate * 0.1;
     const buffer = this.ctx!.createBuffer(1, bufferSize, this.ctx!.sampleRate);
     const data = buffer.getChannelData(0);
     for (let i = 0; i < bufferSize; i++) {
       data[i] = Math.random() * 2 - 1;
     }

     const noise = this.ctx!.createBufferSource();
     noise.buffer = buffer;
     const filter = this.ctx!.createBiquadFilter();
     filter.type = 'highpass';
     filter.frequency.value = 5000;
     
     const gain = this.ctx!.createGain();
     noise.connect(filter);
     filter.connect(gain);
     gain.connect(this.masterGain!);

     gain.gain.setValueAtTime(vol * 0.6, time); // Lower hihat volume
     gain.gain.exponentialRampToValueAtTime(0.01, time + 0.05);
     
     noise.start(time);
     noise.stop(time + 0.05);
  }

  playBass(midiNote: number, time: number, duration: number) {
    const freq = 440 * Math.pow(2, (midiNote - 69) / 12);
    
    // Dual Oscillator for thick bass
    const osc1 = this.ctx!.createOscillator();
    const osc2 = this.ctx!.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    
    osc1.frequency.value = freq;
    osc2.frequency.value = freq * 1.01; // Detune

    const filter = this.ctx!.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(200, time);
    filter.frequency.linearRampToValueAtTime(600, time + 0.1); // Wah effect
    filter.frequency.linearRampToValueAtTime(200, time + duration);

    const gain = this.ctx!.createGain();
    
    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain!);

    gain.gain.setValueAtTime(0.3, time);
    gain.gain.setTargetAtTime(0, time + duration - 0.05, 0.1);

    osc1.start(time);
    osc1.stop(time + duration);
    osc2.start(time);
    osc2.stop(time + duration);
  }

  playChord(notes: number[], time: number, duration: number) {
      notes.forEach((note, i) => {
          // Skip lowest note if it's bass range to avoid mud
          if (i === 0 && note < 40) return;

          const freq = 440 * Math.pow(2, (note - 69) / 12);
          const osc = this.ctx!.createOscillator();
          osc.type = 'triangle'; // Smooth pad sound
          osc.frequency.value = freq;

          const gain = this.ctx!.createGain();
          osc.connect(gain);
          gain.connect(this.masterGain!);

          // Slow attack pad
          gain.gain.setValueAtTime(0, time);
          gain.gain.linearRampToValueAtTime(0.03, time + 1.0); // Very quiet
          gain.gain.setTargetAtTime(0, time + duration * 3, 2.0); // Long release

          osc.start(time);
          osc.stop(time + duration * 4); // Let it ring out
      });
  }
}

// Global synth instance
const synth = new VaporwaveSynth();

export const MusicPlayer: React.FC = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.3);
  const [isHovered, setIsHovered] = useState(false);
  
  // Initialize volume
  useEffect(() => {
    synth.setVolume(volume);
  }, [volume]);

  // Cleanup on unmount
  useEffect(() => {
      return () => {
          synth.stop();
      };
  }, []);

  const togglePlay = () => {
    if (isPlaying) {
        synth.stop();
        setIsPlaying(false);
    } else {
        synth.start();
        synth.setVolume(volume);
        setIsPlaying(true);
    }
  };

  return (
    <div 
      className="absolute bottom-6 right-6 pointer-events-auto z-50 flex items-center gap-4 bg-black/40 backdrop-blur-md p-3 pr-5 rounded-full border border-pink-500/30 shadow-[0_0_15px_rgba(255,113,206,0.2)] transition-all duration-300 hover:border-pink-500/80 hover:shadow-[0_0_25px_rgba(255,113,206,0.4)] hover:bg-black/60"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      
      <button 
        onClick={togglePlay}
        className="flex items-center justify-center text-pink-400 hover:text-white transition-colors focus:outline-none"
        aria-label={isPlaying ? "Mute music" : "Play music"}
      >
        <div className={`mr-2 ${isPlaying ? 'animate-[spin_3s_linear_infinite]' : ''}`}>
             <Disc size={20} />
        </div>
        {isPlaying ? <Volume2 size={24} /> : <VolumeX size={24} />}
      </button>

      {/* Volume Slider */}
      <div className={`flex items-center transition-all duration-300 ${isHovered || isPlaying ? 'w-24 opacity-100' : 'w-0 opacity-0 overflow-hidden'}`}>
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={volume}
          onChange={(e) => setVolume(parseFloat(e.target.value))}
          className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-pink-500"
          aria-label="Volume control"
        />
      </div>
    </div>
  );
};
