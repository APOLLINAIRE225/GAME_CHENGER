import client from './client';
import { SpinWheelHistoryEntry, SpinWheelLeaderboardEntry, SpinWheelPurchaseResult, SpinWheelSpinResult, SpinWheelStatus } from '../types';

export const getSpinWheelStatus = () => client.get<SpinWheelStatus>('/spin-wheel/status');

export const spinWheel = () => client.post<SpinWheelSpinResult>('/spin-wheel/spin');

export const getSpinWheelHistory = (limit = 20) =>
  client.get<SpinWheelHistoryEntry[]>(`/spin-wheel/history?limit=${limit}`);

export const getSpinWheelLeaderboard = (limit = 20) =>
  client.get<SpinWheelLeaderboardEntry[]>(`/spin-wheel/leaderboard?limit=${limit}`);

export const purchaseSpinWheelPack = (packKey: string) =>
  client.post<SpinWheelPurchaseResult>('/spin-wheel/purchase-spins', { packKey });
