import client from './client';
import { Deposit } from '../types';

export const getAdminNumbers = () =>
  client.get<{ mtn: string; moov: string; orange: string }>('/deposit/admin-numbers');

export const createDeposit = (body: {
  amount: number;
  method: string;
  tier?: string;
  transaction_ref?: string;
  provider?: 'manual' | 'cinetpay';
}) =>
  client.post<{
    message: string;
    deposit: Deposit;
    recipient?: { name: string; phone: string };
  }>('/deposit', body);

export const getMyDeposits = (status?: string) =>
  client.get<Deposit[]>('/deposit/my', { params: status ? { status } : undefined });

export const getDeposit = (id: string) =>
  client.get<Deposit>(`/deposit/${id}`);

export const submitManualDeposit = (
  id: string,
  body: { payer_phone?: string; transaction_code?: string },
) =>
  client.post<{ message: string; deposit: Deposit }>(`/deposit/${id}/submit-manual`, body);

export const cancelDeposit = (id: string) =>
  client.post<{ success: boolean }>(`/deposit/${id}/cancel`);
