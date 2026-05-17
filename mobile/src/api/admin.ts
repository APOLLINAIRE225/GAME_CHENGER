import client from './client';
import {
  AdminStats,
  AdminUser,
  AdminUserSummary,
  Deposit,
  WalletTransaction,
  Withdrawal,
  YouTubeTask,
  YouTubeTaskAudit,
} from '../types';

export const getPendingDeposits = () =>
  client.get<Deposit[]>('/deposit/admin/pending');

export const approveDeposit = (id: string, note = '') =>
  client.patch(`/deposit/admin/${id}/approve`, { note });

export const rejectDeposit = (id: string, reason: string) =>
  client.patch(`/deposit/admin/${id}/reject`, { reason });

export const getDepositHistory = (status = 'all') =>
  client.get<Deposit[]>(`/deposit/admin/history?status=${status}`);

export const getPendingWithdrawals = () =>
  client.get<Withdrawal[]>('/wallet/admin/withdrawals/pending');

export const approveWithdrawal = (id: string, note = '', transaction_ref = '') =>
  client.patch(`/wallet/admin/withdrawals/${id}/approve`, { note, transaction_ref });

export const rejectWithdrawal = (id: string, reason: string) =>
  client.patch(`/wallet/admin/withdrawals/${id}/reject`, { reason });

export const getWithdrawalHistory = (status = 'all') =>
  client.get<Withdrawal[]>(`/wallet/admin/withdrawals/history?status=${status}`);

export const getUsers = () =>
  client.get<AdminUser[]>('/wallet/admin/users');

export const getUserSummary = (id: string) =>
  client.get<AdminUserSummary>(`/wallet/admin/users/${id}/summary`);

export const getTransactions = (userId?: string) =>
  client.get<WalletTransaction[]>(`/wallet/admin/transactions${userId ? `?user_id=${userId}` : ''}`);

export const getStats = () =>
  client.get<AdminStats>('/wallet/admin/stats');

export const getYouTubeTasksAdmin = () =>
  client.get<YouTubeTask[]>('/youtube-tasks/admin/list');

export const createYouTubeTask = (body: {
  title: string;
  description?: string;
  youtube_url: string;
  reward_amount: number;
  secret_code: string;
  status?: string;
  max_attempts_per_user?: number;
}) => client.post<YouTubeTask>('/youtube-tasks/admin', body);

export const updateYouTubeTask = (id: string, body: Record<string, unknown>) =>
  client.patch<YouTubeTask>(`/youtube-tasks/admin/${id}`, body);

export const getYouTubeTaskAudit = (id: string) =>
  client.get<YouTubeTaskAudit>(`/youtube-tasks/admin/${id}/claims`);

export const revokeYouTubeTaskClaim = (taskId: string, claimId: string, reason?: string) =>
  client.post(`/youtube-tasks/admin/${taskId}/claims/${claimId}/revoke`, { reason });
