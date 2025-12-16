export enum GameStatus {
  IDLE = 'IDLE',
  PLAYING = 'PLAYING',
  GAME_OVER = 'GAME_OVER'
}

export interface GameState {
  status: GameStatus;
  score: number;
  speed: number;
  health: number;
}

export interface Commentary {
  text: string;
  id: number;
  emotion: 'excited' | 'concerned' | 'neutral';
}

export type Controls = {
  left: boolean;
  right: boolean;
};

// 3D Component Types
export interface ObstacleData {
  id: string;
  x: number;
  z: number;
  type: 'box' | 'cylinder' | 'coin';
  color: string;
}