const BASE = '/api';

type ApiError = {
  message?: string;
};

function token() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('gc_token');
}

async function req<T>(path: string, options?: RequestInit): Promise<T> {
  const headers = new Headers({ 'Content-Type': 'application/json' });
  const t = token();
  if (t) headers.set('Authorization', `Bearer ${t}`);

  const res = await fetch(`${BASE}${path}`, { ...options, headers });
  const data = await res.json() as ApiError & T;
  if (!res.ok) throw new Error(data.message ?? 'Erreur API');
  return data;
}

export const api = {
  auth: {
    register: (body: object) => req('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
    login:    (body: object) => req('/auth/login',    { method: 'POST', body: JSON.stringify(body) }),
    me:       ()             => req('/auth/me'),
  },
  wallet: {
    balance: () => req('/wallet/balance'),
    transactions: () => req('/wallet/transactions'),
    withdrawals: () => req('/wallet/withdrawals'),
    withdraw: (body: object) => req('/wallet/withdraw', { method: 'POST', body: JSON.stringify(body) }),
    matches: () => req('/wallet/matches'),
    leaderboard: (limit = 20) => req(`/wallet/leaderboard?limit=${limit}`),
  },
  deposit: {
    adminNumbers: ()             => req<{ mtn: string; moov: string; orange: string }>('/deposit/admin-numbers'),
    create:       (body: object) => req('/deposit', { method: 'POST', body: JSON.stringify(body) }),
    history:      ()             => req('/deposit/history'),
    my:           (status?: string) => req(`/deposit/my${status ? `?status=${status}` : ''}`),
    one:          (id: string)      => req(`/deposit/${id}`),
    submitManual: (id: string, body: object) => req(`/deposit/${id}/submit-manual`, { method: 'POST', body: JSON.stringify(body) }),
    cancel:       (id: string)      => req(`/deposit/${id}/cancel`, { method: 'POST' }),
    verify:       (txnId: string) => req(`/deposit/cinetpay/verify/${txnId}`, { method: 'POST' }),
  },
  admin: {
    // Dépôts en attente + historique
    pending:        ()                            => req('/deposit/admin/pending'),
    approve:        (id: string, note = '')       => req(`/deposit/admin/${id}/approve`, { method: 'PATCH', body: JSON.stringify({ note }) }),
    reject:         (id: string, reason: string)  => req(`/deposit/admin/${id}/reject`,  { method: 'PATCH', body: JSON.stringify({ reason }) }),
    depositsHistory: (status = 'all')             => req(`/deposit/admin/history?status=${status}`),

    // Retraits en attente + historique
    pendingWithdrawals: () => req('/wallet/admin/withdrawals/pending'),
    approveWithdrawal: (id: string, note = '', transaction_ref = '') =>
      req(`/wallet/admin/withdrawals/${id}/approve`, { method: 'PATCH', body: JSON.stringify({ note, transaction_ref }) }),
    rejectWithdrawal: (id: string, reason: string) =>
      req(`/wallet/admin/withdrawals/${id}/reject`, { method: 'PATCH', body: JSON.stringify({ reason }) }),
    withdrawalsHistory: (status = 'all') => req(`/wallet/admin/withdrawals/history?status=${status}`),

    // Utilisateurs
    users:          ()               => req('/wallet/admin/users'),
    userSummary:    (id: string)     => req(`/wallet/admin/users/${id}/summary`),

    // Transactions ledger
    transactions:   (userId?: string) => req(`/wallet/admin/transactions${userId ? `?user_id=${userId}` : ''}`),

    // Stats globales
    stats:          ()               => req('/wallet/admin/stats'),
    youtubeTasks:   ()               => req('/youtube-tasks/admin/list'),
    createYouTubeTask: (body: object) => req('/youtube-tasks/admin', { method: 'POST', body: JSON.stringify(body) }),
    updateYouTubeTask: (id: string, body: object) => req(`/youtube-tasks/admin/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    youtubeTaskAudit: (id: string) => req(`/youtube-tasks/admin/${id}/claims`),
    revokeYouTubeTaskClaim: (taskId: string, claimId: string, body: object) =>
      req(`/youtube-tasks/admin/${taskId}/claims/${claimId}/revoke`, { method: 'POST', body: JSON.stringify(body) }),
  },
  tournament: {
    current: () => req('/tournament/current'),
  },
};
