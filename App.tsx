
import React, { useState, useEffect, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { GameScene } from './components/GameScene';
import { Overlay } from './components/Overlay';
import { MusicPlayer } from './components/MusicPlayer';
import { GameStatus, Commentary } from './types';
import { getRacingCommentary } from './services/geminiService';
import { playStartSfx } from './services/audioService';
import { MAX_SPEED } from './constants';

const App: React.FC = () => {
  const [status, setStatus] = useState<GameStatus>(GameStatus.IDLE);
  const [score, setScore] = useState(0);
  const [speed, setSpeed] = useState(0);
  const [commentary, setCommentary] = useState<Commentary | null>(null);

  // Helper to fetch commentary locally
  const triggerCommentary = useCallback(async (event: string, value: number | undefined, emotion: Commentary['emotion']) => {
    const text = await getRacingCommentary(event, value);
    
    if (!text) return;

    setCommentary({
      id: Date.now(),
      text,
      emotion
    });
  }, []);

  const startGame = () => {
    setStatus(GameStatus.PLAYING);
    setScore(0);
    setSpeed(0);
    setCommentary(null);
    playStartSfx();
    triggerCommentary("START", undefined, 'excited');
  };

  const handleCrash = useCallback(() => {
    if (status === GameStatus.GAME_OVER) return;
    setStatus(GameStatus.GAME_OVER);
    // Pass final score to crash commentary
    triggerCommentary("CRASH", score, 'concerned');
  }, [status, score, triggerCommentary]);

  const handleCollectCoin = useCallback(() => {
    triggerCommentary("COIN", undefined, 'excited');
  }, [triggerCommentary]);

  const handleScoreUpdate = useCallback((newScore: number) => {
    setScore(newScore);
  }, []);

  const handleSpeedUpdate = useCallback((newSpeed: number) => {
    setSpeed(newSpeed);
  }, []);

  // Periodic Commentary based on performance
  useEffect(() => {
    if (status !== GameStatus.PLAYING) return;
    
    // Check for speed milestones or boredom randomly
    const interval = setInterval(() => {
      if (Math.random() > 0.7) {
        if (speed > MAX_SPEED * 0.8) {
           triggerCommentary("HIGHSPEED", Math.floor(speed * 200), 'excited');
        } else if (speed > MAX_SPEED * 0.5) {
           triggerCommentary("CRUISE", undefined, 'neutral');
        }
      }
    }, 8000); // Back to 8s since local calls are cheap

    return () => clearInterval(interval);
  }, [status, speed, triggerCommentary]);

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden">
      <Canvas shadows dpr={[1, 2]}>
        <GameScene 
          status={status}
          onGameOver={() => {}} // Handled by onCrash now for immediacy
          onScoreUpdate={handleScoreUpdate}
          onSpeedUpdate={handleSpeedUpdate}
          onCrash={handleCrash}
          onCollectCoin={handleCollectCoin}
        />
      </Canvas>
      
      <Overlay 
        status={status}
        score={score}
        speed={speed}
        commentary={commentary}
        startGame={startGame}
        resetGame={startGame}
      />

      <MusicPlayer />
      
      {/* Subtle vignette */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.6)_100%)]" />
    </div>
  );
};

export default App;