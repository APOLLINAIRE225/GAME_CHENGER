import { create } from 'zustand';
import * as marketplaceApi from '../api/marketplace';
import { MarketplaceSnapshot } from '../types';

interface MarketplaceState {
  snapshot: MarketplaceSnapshot | null;
  loading: boolean;
  fetchSnapshot: () => Promise<void>;
}

export const useMarketplaceStore = create<MarketplaceState>((set) => ({
  snapshot: null,
  loading: false,

  fetchSnapshot: async () => {
    set({ loading: true });
    try {
      const { data } = await marketplaceApi.getMarketplaceSnapshot();
      set({ snapshot: data });
    } finally {
      set({ loading: false });
    }
  },
}));
