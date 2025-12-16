import React from 'react';
import { GameStatus, Commentary } from '../types';
import { Trophy, Zap, AlertTriangle, Activity } from 'lucide-react';

interface OverlayProps {
  status: GameStatus;
  score: number;
  speed: number;
  commentary: Commentary | null;
  startGame: () => void;
  resetGame: () => void;
}

export const Overlay: React.FC<OverlayProps> = ({ 
  status, 
  score, 
  speed, 
  commentary, 
  startGame, 
  resetGame 
}) => {
  const speedPercent = Math.min(100, (speed / 1.5) * 100);

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-6">
      {/* Header HUD */}
      <div className="flex justify-between items-start w-full max-w-4xl mx-auto">
        {/* Score Board */}
        <div className="bg-black/40 backdrop-blur-md border border-cyan-500/30 p-4 rounded-lg text-cyan-400">
          <div className="flex items-center gap-2 mb-1">
            <Trophy className="w-4 h-4" />
            <span className="text-xs uppercase tracking-widest opacity-80">走行距離</span>
          </div>
          <div className="text-3xl font-bold font-mono">{score.toLocaleString()} m</div>
        </div>

        {/* Speedometer */}
        <div className="bg-black/40 backdrop-blur-md border border-pink-500/30 p-4 rounded-lg text-pink-400 w-48">
          <div className="flex items-center gap-2 mb-2">
            <Zap className="w-4 h-4" />
            <span className="text-xs uppercase tracking-widest opacity-80">速度</span>
          </div>
          <div className="h-2 w-full bg-gray-800 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-pink-500 to-yellow-400 transition-all duration-200"
              style={{ width: `${speedPercent}%` }}
            />
          </div>
          <div className="flex justify-between text-xs mt-1 font-mono opacity-80">
            <span>0</span>
            <span>{Math.floor(speed * 200)} km/h</span>
          </div>
        </div>
      </div>

      {/* Center Messages (Start/End) */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-auto">
        {status === GameStatus.IDLE && (
          <div className="text-center bg-black/80 p-8 rounded-2xl border-2 border-cyan-500 shadow-[0_0_50px_rgba(0,243,255,0.3)]">
            <h1 className="text-5xl md:text-7xl font-bold text-white mb-4 tracking-tighter italic">
              NEON <span className="text-cyan-400">RACER</span>
            </h1>
            <p className="text-gray-400 mb-8 max-w-md mx-auto">
              障害物を回避せよ。グリッドを生き残れ。<br/>
              Gemini AIがあなたの走りをリアルタイム実況。
            </p>
            <div className="flex flex-col md:flex-row gap-4 justify-center mb-6 text-sm text-gray-500">
              <span className="flex items-center justify-center gap-1"><kbd className="bg-gray-800 px-2 py-1 rounded">←</kbd> 左 / Swipe Left</span>
              <span className="flex items-center justify-center gap-1"><kbd className="bg-gray-800 px-2 py-1 rounded">→</kbd> 右 / Swipe Right</span>
            </div>
            <button 
              onClick={startGame}
              className="bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-3 px-8 rounded-full text-xl transition-all transform hover:scale-105"
            >
              エンジン始動
            </button>
          </div>
        )}

        {status === GameStatus.GAME_OVER && (
          <div className="text-center bg-black/90 p-8 rounded-2xl border-2 border-red-500 shadow-[0_0_50px_rgba(255,0,0,0.4)]">
            <AlertTriangle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h2 className="text-4xl font-bold text-white mb-2">クラッシュ！</h2>
            <div className="text-6xl font-mono text-cyan-400 mb-6">{score.toLocaleString()}</div>
            <button 
              onClick={resetGame}
              className="bg-white hover:bg-gray-200 text-black font-bold py-3 px-8 rounded-full text-xl transition-all transform hover:scale-105"
            >
              再挑戦
            </button>
          </div>
        )}
      </div>

      {/* AI Commentary Box */}
      <div className="w-full max-w-2xl mx-auto mt-auto mb-4 pointer-events-none">
         {commentary && (
            <div 
              key={commentary.id} // Re-animate on new ID
              className="animate-in fade-in slide-in-from-bottom-4 duration-500"
            >
               <div className={`
                 relative p-4 rounded-r-xl border-l-4 bg-gradient-to-r from-black/80 to-transparent backdrop-blur-sm
                 ${commentary.emotion === 'excited' ? 'border-yellow-400' : 
                   commentary.emotion === 'concerned' ? 'border-red-500' : 'border-cyan-400'}
               `}>
                  <div className="flex items-center gap-3 mb-1">
                    <div className="relative">
                       <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse absolute -top-1 -right-1" />
                       <Activity className="w-5 h-5 text-gray-400" />
                    </div>
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Gemini 実況</span>
                  </div>
                  <p className="text-xl md:text-2xl font-bold text-white italic drop-shadow-md font-sans">
                    "{commentary.text}"
                  </p>
               </div>
            </div>
         )}
      </div>
    </div>
  );
};