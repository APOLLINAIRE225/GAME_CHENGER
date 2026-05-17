import client from './client';
import { RouteMagicLeaderboardEntry, RouteMagicResultPayload } from '../games/routeMagic/types';

export const submitRouteMagicResult = (body: RouteMagicResultPayload) =>
  client.post('/games/route-magic/results', body);

export const getRouteMagicLeaderboard = (limit = 20) =>
  client.get<RouteMagicLeaderboardEntry[]>(`/games/route-magic/leaderboard?limit=${limit}`);
