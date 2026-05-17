import { create } from 'zustand';
import { User } from '../types';
import { clearToken, clearUser, getToken, getUser, saveToken, saveUser } from '../lib/secureSession';

interface AuthState {
  user: User | null;
  token: string | null;
  setAuth: (user: User, token: string) => Promise<void>;
  logout: () => Promise<void>;
  hydrate: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,

  setAuth: async (user, token) => {
    await saveToken(token);
    await saveUser(JSON.stringify(user));
    set({ user, token });
  },

  logout: async () => {
    await clearToken();
    await clearUser();
    set({ user: null, token: null });
  },

  hydrate: async () => {
    const token = await getToken();
    const raw = await getUser();
    if (token && raw) {
      set({ token, user: JSON.parse(raw) });
    }
  },
}));
