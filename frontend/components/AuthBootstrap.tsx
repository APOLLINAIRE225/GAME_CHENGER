'use client';
import { useEffect } from 'react';
import { api } from '@/lib/api';
import { useStore } from '@/lib/store';

type AuthUser = {
  id: string;
  username: string;
  email: string;
  role: string;
};

function readCachedUser(): AuthUser | null {
  const raw = localStorage.getItem('gc_user');
  if (!raw) return null;

  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    localStorage.removeItem('gc_user');
    return null;
  }
}

export default function AuthBootstrap() {
  const hydrated = useStore((s) => s.hydrated);
  const setAuth = useStore((s) => s.setAuth);
  const setBalance = useStore((s) => s.setBalance);
  const setHydrated = useStore((s) => s.setHydrated);
  const logout = useStore((s) => s.logout);

  useEffect(() => {
    if (hydrated) return;

    const token = localStorage.getItem('gc_token');
    if (!token) {
      setHydrated(true);
      return;
    }

    const cachedUser = readCachedUser();
    if (cachedUser) {
      setAuth(cachedUser, token);
    }
    setHydrated(true);

    Promise.all([
      api.auth.me() as Promise<AuthUser>,
      (api.wallet.balance() as Promise<{ balance: number }>).catch(() => null),
    ])
      .then(([user, wallet]) => {
        setAuth(user, token);
        if (wallet) setBalance(wallet.balance);
      })
      .catch((error: unknown) => {
        const message = error instanceof Error ? error.message : '';
        const shouldLogout =
          /unauthorized|unauthenticated|jwt|token|forbidden|401|403/i.test(message);

        if (shouldLogout || !cachedUser) {
          logout();
        }
      })
      .finally(() => setHydrated(true));
  }, [hydrated, logout, setAuth, setBalance, setHydrated]);

  return null;
}
