export enum GameState {
  IDLE = 'IDLE',           // Main menu
  WAITING = 'WAITING',     // Waiting for signal (Red)
  READY = 'READY',         // Signal active (Green - CLICK NOW!)
  TOO_SOON = 'TOO_SOON',   // Clicked before signal
  FINISHED = 'FINISHED',   // Result screen
}

export enum ReactionRank {
  GODLIKE = 'GODLIKE',     // < 200ms
  LEGEND = 'LEGEND',       // 200-300ms
  AVERAGE = 'AVERAGE',     // 300-400ms
  SLOW = 'SLOW',           // > 400ms
}

export interface ScoreEntry {
  id: string;
  name: string;
  time: number;
  level: number;
  timestamp: number;
}

export interface GameSettings {
  level: number;
  isHardMode: boolean;
  soundEnabled: boolean;
  playerName: string;
}

export interface LevelConfig {
  name: string;
  minDelay: number;
  maxDelay: number;
  color: string;
  hasFakes?: boolean;
  smallTarget?: boolean;
  randomPos?: boolean;
}

export const LEVELS: Record<number, LevelConfig> = {
  1: { name: 'Warm Up', minDelay: 2000, maxDelay: 5000, color: 'bg-emerald-500' },
  2: { name: 'Speed Demon', minDelay: 1000, maxDelay: 3500, color: 'bg-blue-500' },
  3: { name: 'Trickster', minDelay: 1500, maxDelay: 4000, hasFakes: true, color: 'bg-purple-500' },
  4: { name: 'Precision', minDelay: 1000, maxDelay: 3000, smallTarget: true, color: 'bg-orange-500' },
  5: { name: 'Chaos', minDelay: 500, maxDelay: 3000, randomPos: true, color: 'bg-red-600' },
};