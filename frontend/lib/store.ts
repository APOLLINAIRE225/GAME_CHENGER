'use client';
import { create } from 'zustand';

interface User {
  id: string;
  username: string;
  email: string;
  role: string;
}

interface Store {
  user: User | null;
  token: string | null;
  balance: number;
  hydrated: boolean;
  setAuth: (user: User, token: string) => void;
  setBalance: (balance: number) => void;
  setHydrated: (hydrated: boolean) => void;
  logout: () => void;
}

export const useStore = create<Store>((set) => ({
  user: null,
  token: null,
  balance: 0,
  hydrated: false,
  setAuth: (user, token) => {
    localStorage.setItem('gc_token', token);
    localStorage.setItem('gc_user', JSON.stringify(user));
    set({ user, token });
  },
  setBalance: (balance) => set({ balance }),
  setHydrated: (hydrated) => set({ hydrated }),
  logout: () => {
    localStorage.removeItem('gc_token');
    localStorage.removeItem('gc_user');
    set({ user: null, token: null, balance: 0, hydrated: true });
  },
}));
