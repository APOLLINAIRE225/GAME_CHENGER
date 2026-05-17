import client from './client';

export const login = (email: string, password: string) =>
  client.post<{ token: string; user: import('../types').User }>('/auth/login', { email, password });

export const register = (username: string, email: string, password: string, phone?: string) =>
  client.post<{ token: string; user: import('../types').User }>('/auth/register', {
    username,
    email,
    password,
    phone,
  });

export const getMe = () => client.get('/auth/me');
