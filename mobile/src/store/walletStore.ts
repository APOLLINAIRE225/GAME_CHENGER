import { create } from 'zustand';
import { WalletTransaction, Withdrawal } from '../types';
import * as walletApi from '../api/wallet';

interface WalletState {
  balance: number;
  transactions: WalletTransaction[];
  withdrawals: Withdrawal[];
  loading: boolean;
  fetchBalance: () => Promise<void>;
  fetchTransactions: () => Promise<void>;
  fetchWithdrawals: () => Promise<void>;
}

export const useWalletStore = create<WalletState>((set) => ({
  balance: 0,
  transactions: [],
  withdrawals: [],
  loading: false,

  fetchBalance: async () => {
    const { data } = await walletApi.getBalance();
    set({ balance: data.balance });
  },

  fetchTransactions: async () => {
    set({ loading: true });
    const { data } = await walletApi.getTransactions();
    set({ transactions: data, loading: false });
  },

  fetchWithdrawals: async () => {
    const { data } = await walletApi.getWithdrawals();
    set({ withdrawals: data });
  },
}));
