import { create } from 'zustand';
import * as spinWheelApi from '../api/spinWheel';
import { SpinWheelHistoryEntry, SpinWheelLeaderboardEntry, SpinWheelPurchaseResult, SpinWheelSpinResult, SpinWheelStatus } from '../types';

interface SpinWheelState {
  status: SpinWheelStatus | null;
  history: SpinWheelHistoryEntry[];
  leaderboard: SpinWheelLeaderboardEntry[];
  lastReward: SpinWheelSpinResult | null;
  loading: boolean;
  spinning: boolean;
  fetchStatus: () => Promise<void>;
  fetchHistory: () => Promise<void>;
  fetchLeaderboard: () => Promise<void>;
  spin: () => Promise<SpinWheelSpinResult>;
  purchaseSpins: (packKey: string) => Promise<SpinWheelPurchaseResult>;
  clearLastReward: () => void;
}

export const useSpinWheelStore = create<SpinWheelState>((set) => ({
  status: null,
  history: [],
  leaderboard: [],
  lastReward: null,
  loading: false,
  spinning: false,

  fetchStatus: async () => {
    set({ loading: true });
    try {
      const { data } = await spinWheelApi.getSpinWheelStatus();
      set({ status: data });
    } finally {
      set({ loading: false });
    }
  },

  fetchHistory: async () => {
    const { data } = await spinWheelApi.getSpinWheelHistory();
    set({ history: data });
  },

  fetchLeaderboard: async () => {
    const { data } = await spinWheelApi.getSpinWheelLeaderboard();
    set({ leaderboard: data });
  },

  spin: async () => {
    set({ spinning: true });
    try {
      const { data } = await spinWheelApi.spinWheel();
      set((state) => ({
        lastReward: data,
        status: state.status
          ? {
              ...state.status,
              balance: data.balance,
              xp: data.xp,
              vipLevel: data.vipLevel,
              spinsAvailable: data.spinsAvailable,
              freeSpinAvailableAt: data.freeSpinAvailableAt,
              streakCount: data.streakCount,
              totalSpins: state.status.totalSpins + 1,
              freeSpinReady: data.freeSpinAvailableAt ? new Date(data.freeSpinAvailableAt).getTime() <= Date.now() : true,
            }
          : state.status,
      }));
      return data;
    } finally {
      set({ spinning: false });
    }
  },

  purchaseSpins: async (packKey: string) => {
    set({ loading: true });
    try {
      const { data } = await spinWheelApi.purchaseSpinWheelPack(packKey);
      set((state) => ({
        status: state.status
          ? {
              ...state.status,
              balance: data.balance,
              spinsAvailable: data.spinsAvailable,
            }
          : state.status,
      }));
      return data;
    } finally {
      set({ loading: false });
    }
  },

  clearLastReward: () => set({ lastReward: null }),
}));
