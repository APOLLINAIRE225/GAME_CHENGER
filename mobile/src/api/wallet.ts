import client from './client';
import { Withdrawal } from '../types';

export const getBalance = () =>
  client.get<{ balance: number }>('/wallet/balance');

export const getTransactions = () =>
  client.get('/wallet/transactions');

export const getWithdrawals = () =>
  client.get<Withdrawal[]>('/wallet/withdrawals');

export const getWithdrawal = (id: string) =>
  client.get<Withdrawal>(`/wallet/withdrawals/${id}`);

export const requestWithdrawal = (body: {
  amount: number;
  method: string;
  payout_number: string;
  note?: string;
}) => client.post<{ message: string; withdrawal: Withdrawal }>('/wallet/withdraw', body);

export const cancelWithdrawal = (id: string) =>
  client.post<{ success: boolean }>(`/wallet/withdrawals/${id}/cancel`);

export const getMatchHistory = () =>
  client.get('/wallet/matches');

export const getLeaderboard = (limit = 20) =>
  client.get(`/wallet/leaderboard?limit=${limit}`);
