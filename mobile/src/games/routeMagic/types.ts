export type RouteMagicGameState = 'waiting' | 'playing' | 'paused' | 'won' | 'lost';

export type Point = {
  x: number;
  y: number;
};

export type RouteMagicEntityType =
  | 'orb'
  | 'tree'
  | 'barrier'
  | 'fire'
  | 'rock'
  | 'bridge'
  | 'laser';

export type RouteMagicPlayerAction = 'run' | 'jump' | 'slide';

export type RouteMagicSpawnPattern = {
  lane: 0 | 1 | 2;
  type: RouteMagicEntityType;
  action?: Extract<RouteMagicPlayerAction, 'jump' | 'slide'>;
  value?: number;
};

export type RouteMagicLevel = {
  id: number;
  label: string;
  difficulty: 'facile' | 'moyen' | 'difficile';
  distanceStart: number;
  environment: 'jungle' | 'ruins' | 'lava' | 'night';
  baseSpeed: number;
  speedRamp: number;
  spawnIntervalMs: number;
  orbValue: number;
  patterns: RouteMagicSpawnPattern[][];
};

export type RouteMagicEntity = {
  id: string;
  lane: 0 | 1 | 2;
  type: RouteMagicEntityType;
  z: number;
  action?: Extract<RouteMagicPlayerAction, 'jump' | 'slide'>;
  value?: number;
  collected?: boolean;
};

export type RouteMagicResultPayload = {
  game: 'route_magic';
  score: number;
  time: number;
  level: number;
  won: boolean;
};

export type RouteMagicLeaderboardEntry = {
  rank: number;
  user_id: string;
  username: string;
  best_score: number;
  best_time: number | null;
  best_level: number;
  wins: number;
};

export type RouteMagicSessionResult = {
  score: number;
  timeSpent: number;
  won: boolean;
  levelReached: number;
  distance: number;
  orbs: number;
  maxCombo: number;
};
