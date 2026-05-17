'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { useStore } from '@/lib/store';

// ─── Types ─────────────────────────────────────────────────────────────────

type PendingDeposit = {
  id: string;
  amount: number;
  provider?: string;
  method: string;
  channel?: string | null;
  currency?: string;
  reference?: string | null;
  transaction_ref?: string | null;
  transaction_code?: string | null;
  payer_phone?: string | null;
  recipient_phone?: string | null;
  recipient_name?: string | null;
  tier?: string | null;
  status: string;
  created_at: string;
  submitted_at?: string | null;
  admin_note?: string | null;
  profile: { username: string; email: string; phone: string };
};

type PendingWithdrawal = {
  id: string; amount: number; method: string; payout_number: string;
  created_at: string; admin_note?: string; transaction_ref?: string;
  profile: { username: string; email: string; phone: string };
};

type HistoryDeposit = PendingDeposit & { updated_at: string; rejected_at?: string; approved_at?: string };
type HistoryWithdrawal = PendingWithdrawal & { status: string; updated_at: string };

type AdminUser = {
  id: string; username: string; email: string; phone: string;
  role: string; balance: number; created_at: string;
};

type UserSummary = {
  profile: { id: string; username: string; email: string; phone: string; role: string; created_at: string };
  balance: number;
  deposits: { total: number; count: number };
  withdrawals: { total: number; count: number };
  tournaments: { played: number; wins: number; losses: number; total_mise: number; total_won: number };
  recent_transactions: { id: string; type: string; direction: string; amount: number; balance_after: number; description: string; created_at: string }[];
};

type AdminStats = {
  total_balance_in_wallets: number;
  deposits: { approved_total: number; approved_count: number; pending_count: number; rejected_count: number };
  withdrawals: { approved_total: number; approved_count: number; pending_count: number; rejected_count: number };
  user_count: number;
  total_matches_played: number;
};

type LiveFeedItem = {
  id: string; type: 'join' | 'tournament_start' | 'winner'; message: string; amount?: number; createdAt: string;
};

type LiveSnapshot = {
  stats: { activeMatches: number; queuedMatches: number; activePlayers: number; livePayout: number };
  matches: { id: string; level: string; prize: number; status: 'waiting' | 'countdown' | 'playing'; playerCount: number; activePlayers: number; currentRound: number; totalRounds: number }[];
  recentWinners: { message: string; amount: number; createdAt: string }[];
  feed: LiveFeedItem[];
};

// ─── Helpers ────────────────────────────────────────────────────────────────

function getErrorMessage(e: unknown) { return e instanceof Error ? e.message : 'Une erreur est survenue'; }

const OPERATOR_COLOR: Record<string, string> = {
  mtn: '#F59E0B', moov: '#3B82F6', orange: '#F97316', stripe: '#8B5CF6',
};

const STATUS_STYLE: Record<string, { color: string; bg: string; label: string }> = {
  initiated: { color: '#60A5FA', bg: 'rgba(96,165,250,0.12)', label: 'À payer' },
  pending:  { color: '#F59E0B', bg: 'rgba(245,158,11,0.12)',  label: 'En attente' },
  pending_verification: { color: '#F59E0B', bg: 'rgba(245,158,11,0.12)', label: 'Vérification' },
  approved: { color: '#10B981', bg: 'rgba(16,185,129,0.12)',  label: 'Approuvé' },
  rejected: { color: '#EF4444', bg: 'rgba(239,68,68,0.12)',   label: 'Rejeté' },
  cancelled: { color: '#94A3B8', bg: 'rgba(148,163,184,0.12)', label: 'Annulé' },
  expired: { color: '#F97316', bg: 'rgba(249,115,22,0.12)', label: 'Expiré' },
};

type TabId = 'live' | 'deposits' | 'withdrawals' | 'users' | 'stats';

// ─── Main Component ─────────────────────────────────────────────────────────

export default function AdminPage() {
  const router   = useRouter();
  const user     = useStore((s) => s.user);
  const hydrated = useStore((s) => s.hydrated);

  const [activeTab, setActiveTab] = useState<TabId>('live');

  // Pending
  const [deposits,     setDeposits]     = useState<PendingDeposit[]>([]);
  const [withdrawals,  setWithdrawals]  = useState<PendingWithdrawal[]>([]);

  // History
  const [depHistory,   setDepHistory]   = useState<HistoryDeposit[]>([]);
  const [wthHistory,   setWthHistory]   = useState<HistoryWithdrawal[]>([]);
  const [depFilter,    setDepFilter]    = useState('all');
  const [wthFilter,    setWthFilter]    = useState('all');
  const [depSubTab,    setDepSubTab]    = useState<'pending' | 'history'>('pending');
  const [wthSubTab,    setWthSubTab]    = useState<'pending' | 'history'>('pending');

  // Users
  const [users,        setUsers]        = useState<AdminUser[]>([]);
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [userSummary,  setUserSummary]  = useState<UserSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [userSearch,   setUserSearch]   = useState('');

  // Stats
  const [adminStats,   setAdminStats]   = useState<AdminStats | null>(null);

  // UI
  const [loading,  setLoading]   = useState(true);
  const [acting,   setActing]    = useState<string | null>(null);
  const [rejectId, setRejectId]  = useState<string | null>(null);
  const [reason,   setReason]    = useState('');
  const [toast,    setToast]     = useState<string | null>(null);
  const [liveSnapshot, setLiveSnapshot] = useState<LiveSnapshot | null>(null);

  useEffect(() => {
    if (!hydrated) return;
    if (!user) { router.push('/login'); return; }
    if (user.role !== 'admin') { router.push('/dashboard'); return; }
    loadPending();
  }, [hydrated, user, router]);

  useEffect(() => {
    if (!hydrated || !user || user.role !== 'admin') return;
    const socket = getSocket();
    if (!socket.connected) socket.connect();
    const token = localStorage.getItem('gc_token') ?? '';
    const handleSnapshot = (data: LiveSnapshot) => setLiveSnapshot(data);
    socket.emit('subscribe_live_dashboard', { token });
    socket.on('live_snapshot', handleSnapshot);
    return () => { socket.off('live_snapshot', handleSnapshot); };
  }, [hydrated, user]);

  const loadDepHistory = useCallback(() => {
    (api.admin.depositsHistory(depFilter) as Promise<HistoryDeposit[]>)
      .then(setDepHistory).catch(() => {});
  }, [depFilter]);

  const loadWthHistory = useCallback(() => {
    (api.admin.withdrawalsHistory(wthFilter) as Promise<HistoryWithdrawal[]>)
      .then(setWthHistory).catch(() => {});
  }, [wthFilter]);

  const loadUsers = useCallback(() => {
    (api.admin.users() as Promise<AdminUser[]>).then(setUsers).catch(() => {});
  }, []);

  const loadStats = useCallback(() => {
    (api.admin.stats() as Promise<AdminStats>).then(setAdminStats).catch(() => {});
  }, []);

  useEffect(() => {
    if (!hydrated || !user || user.role !== 'admin') return;
    if (activeTab === 'deposits' && depSubTab === 'history') loadDepHistory();
    if (activeTab === 'withdrawals' && wthSubTab === 'history') loadWthHistory();
    if (activeTab === 'users') loadUsers();
    if (activeTab === 'stats') loadStats();
  }, [activeTab, depSubTab, wthSubTab, hydrated, user, loadDepHistory, loadWthHistory, loadUsers, loadStats]);

  useEffect(() => {
    if (activeTab === 'deposits' && depSubTab === 'history') loadDepHistory();
  }, [depFilter, activeTab, depSubTab, loadDepHistory]);

  useEffect(() => {
    if (activeTab === 'withdrawals' && wthSubTab === 'history') loadWthHistory();
  }, [wthFilter, activeTab, wthSubTab, loadWthHistory]);

  if (!hydrated || !user) return null;

  function loadPending() {
    setLoading(true);
    Promise.all([
      api.admin.pending() as Promise<PendingDeposit[]>,
      api.admin.pendingWithdrawals() as Promise<PendingWithdrawal[]>,
    ]).then(([pd, pw]) => { setDeposits(pd); setWithdrawals(pw); })
      .finally(() => setLoading(false));
  }

  async function openUserSummary(userId: string) {
    if (selectedUser === userId) { setSelectedUser(null); setUserSummary(null); return; }
    setSelectedUser(userId);
    setSummaryLoading(true);
    try {
      const s = await api.admin.userSummary(userId) as UserSummary;
      setUserSummary(s);
    } catch { setUserSummary(null); }
    finally { setSummaryLoading(false); }
  }

  function showToast(msg: string) { setToast(msg); setTimeout(() => setToast(null), 3500); }

  async function approve(id: string) {
    setActing(id);
    try {
      await api.admin.approve(id);
      showToast('✅ Dépôt approuvé — wallet crédité');
      setDeposits((prev) => prev.filter((d) => d.id !== id));
    } catch (e: unknown) { showToast(`❌ ${getErrorMessage(e)}`); }
    finally { setActing(null); }
  }

  async function reject(id: string) {
    if (!reason.trim()) return;
    setActing(id);
    try {
      await api.admin.reject(id, reason);
      showToast('🚫 Dépôt rejeté');
      setDeposits((prev) => prev.filter((d) => d.id !== id));
      setRejectId(null); setReason('');
    } catch (e: unknown) { showToast(`❌ ${getErrorMessage(e)}`); }
    finally { setActing(null); }
  }

  async function approveWithdrawal(id: string) {
    setActing(id);
    try {
      await api.admin.approveWithdrawal(id);
      showToast('✅ Retrait approuvé');
      setWithdrawals((prev) => prev.filter((w) => w.id !== id));
    } catch (e: unknown) { showToast(`❌ ${getErrorMessage(e)}`); }
    finally { setActing(null); }
  }

  async function rejectWithdrawal(id: string) {
    if (!reason.trim()) return;
    setActing(id);
    try {
      await api.admin.rejectWithdrawal(id, reason);
      showToast('🚫 Retrait rejeté et remboursé');
      setWithdrawals((prev) => prev.filter((w) => w.id !== id));
      setRejectId(null); setReason('');
    } catch (e: unknown) { showToast(`❌ ${getErrorMessage(e)}`); }
    finally { setActing(null); }
  }

  const filteredUsers = users.filter((u) =>
    u.username.toLowerCase().includes(userSearch.toLowerCase()) ||
    u.email.toLowerCase().includes(userSearch.toLowerCase()),
  );

  const TABS: { id: TabId; label: string; badge?: number }[] = [
    { id: 'live',        label: '🔴 Live' },
    { id: 'deposits',    label: 'Dépôts',   badge: deposits.length || undefined },
    { id: 'withdrawals', label: 'Retraits', badge: withdrawals.length || undefined },
    { id: 'users',       label: 'Utilisateurs' },
    { id: 'stats',       label: 'Statistiques' },
  ];

  return (
    <main className="flex flex-col min-h-screen px-4 pt-20 pb-24">

      {/* Toast */}
      {toast && (
        <div className="fixed top-16 left-4 right-4 z-50 py-3 px-4 rounded-2xl text-sm font-medium text-center"
          style={{ background: '#1a2235', border: '1px solid #1E293B', color: '#F1F5F9' }}>
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-black" style={{ color: '#F1F5F9' }}>Panel Admin</h1>
          <p className="text-sm" style={{ color: '#64748B' }}>
            {deposits.length} dépôt{deposits.length !== 1 ? 's' : ''} · {withdrawals.length} retrait{withdrawals.length !== 1 ? 's' : ''} en attente
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a href="/admin/youtube-tasks" className="corp-inline-link">
            Missions YouTube
          </a>
          <button onClick={loadPending} className="px-3 py-2 rounded-xl text-xs font-semibold"
            style={{ background: '#1E293B', color: '#94A3B8' }}>
            🔄 Actualiser
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
        {TABS.map((tab) => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className="flex-shrink-0 px-4 py-2 rounded-2xl text-sm font-semibold relative transition-all"
            style={{
              background: activeTab === tab.id ? 'linear-gradient(135deg,#3B82F6,#6366F1)' : '#111827',
              color: activeTab === tab.id ? '#fff' : '#94A3B8',
              border: `1px solid ${activeTab === tab.id ? 'transparent' : '#1E293B'}`,
            }}>
            {tab.label}
            {tab.badge ? (
              <span className="absolute -top-1 -right-1 text-[10px] font-black px-1.5 py-0.5 rounded-full"
                style={{ background: '#EF4444', color: '#fff' }}>
                {tab.badge}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {/* ── TAB: LIVE ─────────────────────────────────────────────────── */}
      {activeTab === 'live' && (
        <section>
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-black" style={{ color: '#F1F5F9' }}>Admin Live</h2>
              <p className="text-xs" style={{ color: '#64748B' }}>Vue temps réel des tournois et gains</p>
            </div>
            <span className="text-xs px-2 py-1 rounded-full" style={{ background: 'rgba(239,68,68,0.12)', color: '#F87171' }}>LIVE</span>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-4">
            <AdminStatCard label="Joueurs en ligne" value={liveSnapshot?.stats.activePlayers ?? 0} accent="#10B981" />
            <AdminStatCard label="Matchs live" value={liveSnapshot?.stats.activeMatches ?? 0} accent="#EF4444" />
            <AdminStatCard label="Files d'attente" value={liveSnapshot?.stats.queuedMatches ?? 0} accent="#F59E0B" />
            <AdminStatCard label="Gains récents" value={`${(liveSnapshot?.stats.livePayout ?? 0).toLocaleString()} XAF`} accent="#38BDF8" />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-3xl p-4" style={{ background: '#111827', border: '1px solid #1E293B' }}>
              <p className="text-sm font-bold mb-3" style={{ color: '#F1F5F9' }}>Matchmaking / Matchs</p>
              <div className="flex flex-col gap-3 max-h-80 overflow-auto pr-1">
                {(liveSnapshot?.matches.length ?? 0) === 0 ? (
                  <p className="text-sm" style={{ color: '#64748B' }}>Aucun tournoi en cours.</p>
                ) : liveSnapshot?.matches.map((match) => (
                  <div key={match.id} className="rounded-2xl p-4" style={{ background: '#0A0F1E', border: '1px solid #1E293B' }}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-bold" style={{ color: '#F8FAFC' }}>{match.level}</span>
                      <span className="text-xs" style={{ color: '#94A3B8' }}>{match.playerCount} joueurs</span>
                    </div>
                    <p className="text-xs" style={{ color: '#64748B' }}>
                      {match.status === 'playing' ? `Round ${match.currentRound}/${match.totalRounds}` : match.status === 'countdown' ? 'Countdown en cours' : 'Lobby en attente'}
                    </p>
                    <p className="text-xs mt-1" style={{ color: '#64748B' }}>
                      Connectés: {match.activePlayers} · Gain: {match.prize.toLocaleString()} XAF
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl p-4" style={{ background: '#111827', border: '1px solid #1E293B' }}>
              <p className="text-sm font-bold mb-3" style={{ color: '#F1F5F9' }}>Flux des gains</p>
              <div className="flex flex-col gap-3 max-h-80 overflow-auto pr-1">
                {(liveSnapshot?.feed.length ?? 0) === 0 ? (
                  <p className="text-sm" style={{ color: '#64748B' }}>Le flux live est vide pour le moment.</p>
                ) : liveSnapshot?.feed.map((item) => (
                  <div key={item.id} className="rounded-2xl px-4 py-3" style={{ background: '#0A0F1E', border: '1px solid #1E293B' }}>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm" style={{ color: '#F8FAFC' }}>{item.message}</span>
                      <span className="text-[11px]" style={{ color: '#64748B' }}>
                        {new Date(item.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ── TAB: DÉPÔTS ───────────────────────────────────────────────── */}
      {activeTab === 'deposits' && (
        <section className="flex flex-col gap-4">
          <div className="flex gap-2 mb-1">
            {(['pending', 'history'] as const).map((sub) => (
              <button key={sub} onClick={() => { setDepSubTab(sub); if (sub === 'history') loadDepHistory(); }}
                className="px-4 py-2 rounded-xl text-sm font-semibold"
                style={{
                  background: depSubTab === sub ? '#1E3A5F' : '#111827',
                  color: depSubTab === sub ? '#38BDF8' : '#94A3B8',
                  border: `1px solid ${depSubTab === sub ? '#38BDF8' : '#1E293B'}`,
                }}>
                {sub === 'pending' ? `En attente (${deposits.length})` : 'Historique'}
              </button>
            ))}
          </div>

          {depSubTab === 'pending' && (
            loading ? <Spinner /> : deposits.length === 0 ? (
              <EmptyState label="Aucun dépôt en attente" />
            ) : deposits.map((d) => (
              <DepositCard key={d.id} d={d} acting={acting} rejectId={rejectId} reason={reason}
                onApprove={() => approve(d.id)}
                onRejectStart={() => setRejectId(d.id)}
                onRejectConfirm={() => reject(d.id)}
                onRejectCancel={() => { setRejectId(null); setReason(''); }}
                onReasonChange={setReason}
              />
            ))
          )}

          {depSubTab === 'history' && (
            <div className="flex flex-col gap-4">
              <div className="flex gap-2 flex-wrap">
                {['all', 'initiated', 'pending_verification', 'approved', 'rejected', 'cancelled', 'expired'].map((s) => (
                  <FilterChip key={s} active={depFilter === s} label={s === 'all' ? 'Tous' : STATUS_STYLE[s]?.label ?? s}
                    color={s === 'all' ? '#94A3B8' : STATUS_STYLE[s]?.color}
                    onClick={() => setDepFilter(s)} />
                ))}
              </div>
              {depHistory.length === 0 ? <EmptyState label="Aucun dépôt trouvé" /> : (
                depHistory.map((d) => (
                  <div key={d.id} className="rounded-3xl p-5" style={{ background: '#111827', border: '1px solid #1E293B' }}>
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <p className="font-bold" style={{ color: '#F1F5F9' }}>{d.profile?.username ?? '—'}</p>
                        <p className="text-xs" style={{ color: '#64748B' }}>{d.profile?.email} · {d.profile?.phone ?? 'N/A'}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span className="text-xs font-bold px-2 py-1 rounded-full"
                          style={{ color: OPERATOR_COLOR[d.channel ?? d.method] ?? '#94A3B8', background: `${OPERATOR_COLOR[d.channel ?? d.method] ?? '#94A3B8'}18` }}>
                          {(d.channel ?? d.method).toUpperCase()}
                        </span>
                        <StatusBadge status={d.status} />
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xl font-black" style={{ color: '#F59E0B' }}>
                        {Number(d.amount).toLocaleString()} XAF
                      </span>
                      <span className="text-xs" style={{ color: '#64748B' }}>
                        {d.tier ? `Niveau ${d.tier} · ` : ''}{new Date(d.created_at).toLocaleString('fr-FR')}
                      </span>
                    </div>
                    {d.reference && (
                      <p className="text-xs mt-2 font-mono" style={{ color: '#38BDF8' }}>Référence: {d.reference}</p>
                    )}
                    {d.transaction_ref && (
                      <p className="text-xs mt-1 font-mono" style={{ color: '#F59E0B' }}>Réf transaction: {d.transaction_ref}</p>
                    )}
                    {d.transaction_code && (
                      <p className="text-xs mt-1" style={{ color: '#94A3B8' }}>Code transaction: {d.transaction_code}</p>
                    )}
                    {d.payer_phone && (
                      <p className="text-xs mt-1" style={{ color: '#94A3B8' }}>Téléphone payeur: {d.payer_phone}</p>
                    )}
                    {d.recipient_phone && (
                      <p className="text-xs mt-1" style={{ color: '#64748B' }}>Numéro bénéficiaire: {d.recipient_phone}</p>
                    )}
                    {d.admin_note && (
                      <p className="text-xs mt-1 italic" style={{ color: '#64748B' }}>Note: {d.admin_note}</p>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </section>
      )}

      {/* ── TAB: RETRAITS ─────────────────────────────────────────────── */}
      {activeTab === 'withdrawals' && (
        <section className="flex flex-col gap-4">
          <div className="flex gap-2 mb-1">
            {(['pending', 'history'] as const).map((sub) => (
              <button key={sub} onClick={() => { setWthSubTab(sub); if (sub === 'history') loadWthHistory(); }}
                className="px-4 py-2 rounded-xl text-sm font-semibold"
                style={{
                  background: wthSubTab === sub ? '#1E3A5F' : '#111827',
                  color: wthSubTab === sub ? '#38BDF8' : '#94A3B8',
                  border: `1px solid ${wthSubTab === sub ? '#38BDF8' : '#1E293B'}`,
                }}>
                {sub === 'pending' ? `En attente (${withdrawals.length})` : 'Historique'}
              </button>
            ))}
          </div>

          {wthSubTab === 'pending' && (
            loading ? <Spinner /> : withdrawals.length === 0 ? (
              <EmptyState label="Aucun retrait en attente" />
            ) : withdrawals.map((w) => (
              <WithdrawalCard key={w.id} w={w} acting={acting} rejectId={rejectId} reason={reason}
                onApprove={() => approveWithdrawal(w.id)}
                onRejectStart={() => setRejectId(w.id)}
                onRejectConfirm={() => rejectWithdrawal(w.id)}
                onRejectCancel={() => { setRejectId(null); setReason(''); }}
                onReasonChange={setReason}
              />
            ))
          )}

          {wthSubTab === 'history' && (
            <div className="flex flex-col gap-4">
              <div className="flex gap-2 flex-wrap">
                {['all', 'approved', 'pending', 'rejected'].map((s) => (
                  <FilterChip key={s} active={wthFilter === s} label={s === 'all' ? 'Tous' : STATUS_STYLE[s]?.label ?? s}
                    color={s === 'all' ? '#94A3B8' : STATUS_STYLE[s]?.color}
                    onClick={() => setWthFilter(s)} />
                ))}
              </div>
              {wthHistory.length === 0 ? <EmptyState label="Aucun retrait trouvé" /> : (
                wthHistory.map((w) => (
                  <div key={w.id} className="rounded-3xl p-5" style={{ background: '#111827', border: '1px solid #1E293B' }}>
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <p className="font-bold" style={{ color: '#F1F5F9' }}>{w.profile?.username ?? '—'}</p>
                        <p className="text-xs" style={{ color: '#64748B' }}>{w.profile?.email} · {w.profile?.phone ?? 'N/A'}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span className="text-xs font-bold px-2 py-1 rounded-full"
                          style={{ color: OPERATOR_COLOR[w.method] ?? '#94A3B8', background: `${OPERATOR_COLOR[w.method] ?? '#94A3B8'}18` }}>
                          {w.method.toUpperCase()}
                        </span>
                        <StatusBadge status={w.status} />
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xl font-black" style={{ color: '#F59E0B' }}>
                        {Number(w.amount).toLocaleString()} XAF
                      </span>
                      <span className="text-xs" style={{ color: '#64748B' }}>
                        {new Date(w.created_at).toLocaleString('fr-FR')}
                      </span>
                    </div>
                    <p className="text-xs mt-1" style={{ color: '#94A3B8' }}>Payout: {w.payout_number}</p>
                    {w.transaction_ref && (
                      <p className="text-xs mt-1 font-mono" style={{ color: '#10B981' }}>Réf paiement: {w.transaction_ref}</p>
                    )}
                    {w.admin_note && (
                      <p className="text-xs mt-1 italic" style={{ color: '#64748B' }}>Note: {w.admin_note}</p>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </section>
      )}

      {/* ── TAB: UTILISATEURS ─────────────────────────────────────────── */}
      {activeTab === 'users' && (
        <section className="flex flex-col gap-4">
          <input
            type="text"
            placeholder="Chercher un utilisateur..."
            value={userSearch}
            onChange={(e) => setUserSearch(e.target.value)}
            className="w-full px-4 py-3 rounded-xl text-sm outline-none"
            style={{ background: '#111827', border: '1px solid #1E293B', color: '#F1F5F9' }}
          />

          {filteredUsers.length === 0 ? (
            <EmptyState label="Aucun utilisateur trouvé" />
          ) : filteredUsers.map((u) => (
            <div key={u.id}>
              <button
                onClick={() => openUserSummary(u.id)}
                className="w-full rounded-3xl p-5 text-left transition-all"
                style={{ background: selectedUser === u.id ? '#0F1E2E' : '#111827', border: `1px solid ${selectedUser === u.id ? '#38BDF8' : '#1E293B'}` }}>
                <div className="flex items-center justify-between">
                  <div className="flex flex-col gap-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold" style={{ color: '#F1F5F9' }}>{u.username}</span>
                      {u.role === 'admin' && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded font-bold" style={{ background: 'rgba(139,92,246,0.2)', color: '#A78BFA' }}>ADMIN</span>
                      )}
                    </div>
                    <span className="text-xs" style={{ color: '#64748B' }}>{u.email}</span>
                    {u.phone && <span className="text-xs" style={{ color: '#64748B' }}>{u.phone}</span>}
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="text-lg font-black" style={{ color: '#10B981' }}>
                      {Number(u.balance).toLocaleString()} XAF
                    </span>
                    <span className="text-xs" style={{ color: '#64748B' }}>
                      {new Date(u.created_at).toLocaleDateString('fr-FR')}
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-end mt-1">
                  <span className="text-xs" style={{ color: '#64748B' }}>
                    {selectedUser === u.id ? '▲ Masquer détails' : '▼ Voir détails'}
                  </span>
                </div>
              </button>

              {selectedUser === u.id && (
                <div className="rounded-3xl p-5 mt-1 flex flex-col gap-4"
                  style={{ background: '#0A0F1E', border: '1px solid #1E293B' }}>
                  {summaryLoading ? <Spinner /> : !userSummary ? (
                    <p className="text-sm" style={{ color: '#64748B' }}>Erreur lors du chargement</p>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 gap-3">
                        <SummaryCard label="Solde actuel" value={`${userSummary.balance.toLocaleString()} XAF`} color="#10B981" />
                        <SummaryCard label="Total déposé" value={`${userSummary.deposits.total.toLocaleString()} XAF`} color="#38BDF8" />
                        <SummaryCard label="Total retiré" value={`${userSummary.withdrawals.total.toLocaleString()} XAF`} color="#F59E0B" />
                        <SummaryCard
                          label="Gain net tournois"
                          value={`${(userSummary.tournaments.total_won - userSummary.tournaments.total_mise).toLocaleString()} XAF`}
                          color={(userSummary.tournaments.total_won - userSummary.tournaments.total_mise) >= 0 ? '#10B981' : '#EF4444'}
                        />
                      </div>

                      <div className="rounded-2xl p-4" style={{ background: '#111827', border: '1px solid #1E293B' }}>
                        <p className="text-xs font-bold mb-2" style={{ color: '#94A3B8' }}>Tournois</p>
                        <div className="grid grid-cols-3 gap-2 text-center">
                          <div>
                            <p className="text-lg font-black" style={{ color: '#F1F5F9' }}>{userSummary.tournaments.played}</p>
                            <p className="text-xs" style={{ color: '#64748B' }}>Joués</p>
                          </div>
                          <div>
                            <p className="text-lg font-black" style={{ color: '#10B981' }}>{userSummary.tournaments.wins}</p>
                            <p className="text-xs" style={{ color: '#64748B' }}>Victoires</p>
                          </div>
                          <div>
                            <p className="text-lg font-black" style={{ color: '#EF4444' }}>{userSummary.tournaments.losses}</p>
                            <p className="text-xs" style={{ color: '#64748B' }}>Défaites</p>
                          </div>
                        </div>
                        <div className="mt-3 grid grid-cols-2 gap-2 text-center">
                          <div>
                            <p className="text-sm font-bold" style={{ color: '#EF4444' }}>{userSummary.tournaments.total_mise.toLocaleString()} XAF</p>
                            <p className="text-xs" style={{ color: '#64748B' }}>Total misé</p>
                          </div>
                          <div>
                            <p className="text-sm font-bold" style={{ color: '#10B981' }}>{userSummary.tournaments.total_won.toLocaleString()} XAF</p>
                            <p className="text-xs" style={{ color: '#64748B' }}>Total gagné</p>
                          </div>
                        </div>
                      </div>

                      {userSummary.recent_transactions.length > 0 && (
                        <div>
                          <p className="text-xs font-bold mb-2" style={{ color: '#94A3B8' }}>Dernières transactions</p>
                          <div className="flex flex-col gap-2 max-h-60 overflow-auto">
                            {userSummary.recent_transactions.map((tx) => (
                              <div key={tx.id} className="flex items-center justify-between px-3 py-2 rounded-xl"
                                style={{ background: '#111827' }}>
                                <div>
                                  <p className="text-xs font-medium" style={{ color: '#F1F5F9' }}>
                                    {tx.description || tx.type}
                                  </p>
                                  <p className="text-[10px]" style={{ color: '#64748B' }}>
                                    {new Date(tx.created_at).toLocaleString('fr-FR')}
                                  </p>
                                </div>
                                <span className="text-sm font-bold"
                                  style={{ color: tx.direction === 'credit' ? '#10B981' : '#EF4444' }}>
                                  {tx.direction === 'credit' ? '+' : '-'}{Number(tx.amount).toLocaleString()} XAF
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          ))}
        </section>
      )}

      {/* ── TAB: STATISTIQUES ─────────────────────────────────────────── */}
      {activeTab === 'stats' && (
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold" style={{ color: '#F1F5F9' }}>Vue financière globale</h2>
            <button onClick={loadStats} className="px-3 py-2 rounded-xl text-xs font-semibold"
              style={{ background: '#1E293B', color: '#94A3B8' }}>
              🔄 Refresh
            </button>
          </div>

          {!adminStats ? (
            <Spinner />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <BigStatCard label="Total wallets" value={`${adminStats.total_balance_in_wallets.toLocaleString()} XAF`} accent="#10B981" />
                <BigStatCard label="Utilisateurs" value={adminStats.user_count.toString()} accent="#38BDF8" />
                <BigStatCard label="Parties jouées" value={adminStats.total_matches_played.toLocaleString()} accent="#A78BFA" />
                <BigStatCard label="Actions en attente" value={(adminStats.deposits.pending_count + adminStats.withdrawals.pending_count).toString()}
                  accent={(adminStats.deposits.pending_count + adminStats.withdrawals.pending_count) > 0 ? '#F59E0B' : '#10B981'} />
              </div>

              <div className="rounded-3xl p-5 flex flex-col gap-3" style={{ background: '#111827', border: '1px solid #1E293B' }}>
                <p className="font-bold mb-1" style={{ color: '#F1F5F9' }}>Dépôts</p>
                <StatRow label="Total approuvé" value={`${adminStats.deposits.approved_total.toLocaleString()} XAF`} color="#10B981" />
                <StatRow label="Approuvés" value={adminStats.deposits.approved_count.toString()} color="#10B981" />
                <StatRow label="En attente" value={adminStats.deposits.pending_count.toString()} color="#F59E0B" />
                <StatRow label="Rejetés" value={adminStats.deposits.rejected_count.toString()} color="#EF4444" />
              </div>

              <div className="rounded-3xl p-5 flex flex-col gap-3" style={{ background: '#111827', border: '1px solid #1E293B' }}>
                <p className="font-bold mb-1" style={{ color: '#F1F5F9' }}>Retraits</p>
                <StatRow label="Total approuvé" value={`${adminStats.withdrawals.approved_total.toLocaleString()} XAF`} color="#10B981" />
                <StatRow label="Approuvés" value={adminStats.withdrawals.approved_count.toString()} color="#10B981" />
                <StatRow label="En attente" value={adminStats.withdrawals.pending_count.toString()} color="#F59E0B" />
                <StatRow label="Rejetés" value={adminStats.withdrawals.rejected_count.toString()} color="#EF4444" />
              </div>

              <div className="rounded-3xl p-5" style={{ background: '#111827', border: '1px solid #1E293B' }}>
                <p className="font-bold mb-3" style={{ color: '#F1F5F9' }}>Bilan plateforme</p>
                <div className="flex items-center justify-between p-3 rounded-2xl" style={{ background: '#0A0F1E' }}>
                  <p className="text-sm" style={{ color: '#94A3B8' }}>
                    Déposé - Retiré
                  </p>
                  <p className="text-lg font-black"
                    style={{ color: (adminStats.deposits.approved_total - adminStats.withdrawals.approved_total) >= 0 ? '#10B981' : '#EF4444' }}>
                    {(adminStats.deposits.approved_total - adminStats.withdrawals.approved_total).toLocaleString()} XAF
                  </p>
                </div>
              </div>
            </>
          )}
        </section>
      )}
    </main>
  );
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function AdminStatCard({ label, value, accent }: { label: string; value: string | number; accent: string }) {
  return (
    <div className="rounded-2xl p-4" style={{ background: '#111827', border: `1px solid ${accent}30` }}>
      <p className="text-xs mb-1" style={{ color: '#64748B' }}>{label}</p>
      <p className="text-xl font-black" style={{ color: accent }}>{value}</p>
    </div>
  );
}

function BigStatCard({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <div className="rounded-2xl p-4" style={{ background: '#111827', border: `1px solid ${accent}30` }}>
      <p className="text-xs mb-1" style={{ color: '#64748B' }}>{label}</p>
      <p className="text-lg font-black leading-tight" style={{ color: accent }}>{value}</p>
    </div>
  );
}

function SummaryCard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="rounded-2xl p-3" style={{ background: '#111827', border: '1px solid #1E293B' }}>
      <p className="text-xs mb-1" style={{ color: '#64748B' }}>{label}</p>
      <p className="text-sm font-black" style={{ color }}>{value}</p>
    </div>
  );
}

function StatRow({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm" style={{ color: '#94A3B8' }}>{label}</span>
      <span className="text-sm font-bold" style={{ color }}>{value}</span>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const s = STATUS_STYLE[status] ?? { color: '#94A3B8', bg: 'rgba(148,163,184,0.12)', label: status };
  return (
    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full"
      style={{ color: s.color, background: s.bg }}>
      {s.label}
    </span>
  );
}

function FilterChip({ active, label, color, onClick }: { active: boolean; label: string; color?: string; onClick: () => void }) {
  return (
    <button onClick={onClick}
      className="px-3 py-1.5 rounded-xl text-xs font-semibold transition-all"
      style={{
        background: active ? `${color ?? '#94A3B8'}20` : '#111827',
        color: active ? (color ?? '#94A3B8') : '#64748B',
        border: `1px solid ${active ? (color ?? '#94A3B8') : '#1E293B'}`,
      }}>
      {label}
    </button>
  );
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="rounded-3xl p-8 text-center" style={{ background: '#111827', border: '1px solid #1E293B' }}>
      <p style={{ color: '#64748B' }}>{label}</p>
    </div>
  );
}

function Spinner() {
  return (
    <div className="flex justify-center py-12">
      <div className="w-8 h-8 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
    </div>
  );
}

type DepositCardProps = {
  d: PendingDeposit; acting: string | null; rejectId: string | null; reason: string;
  onApprove: () => void; onRejectStart: () => void;
  onRejectConfirm: () => void; onRejectCancel: () => void;
  onReasonChange: (v: string) => void;
};

function DepositCard({ d, acting, rejectId, reason, onApprove, onRejectStart, onRejectConfirm, onRejectCancel, onReasonChange }: DepositCardProps) {
  return (
    <div className="rounded-3xl p-5 flex flex-col gap-4" style={{ background: '#111827', border: '1px solid #1E293B' }}>
      <div className="flex items-start justify-between">
        <div>
          <p className="font-bold" style={{ color: '#F1F5F9' }}>{d.profile?.username ?? '—'}</p>
          <p className="text-xs" style={{ color: '#64748B' }}>{d.profile?.email} · {d.profile?.phone ?? 'N/A'}</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <span className="text-xs font-bold px-2 py-1 rounded-full"
            style={{ color: OPERATOR_COLOR[d.channel ?? d.method] ?? '#94A3B8', background: `${OPERATOR_COLOR[d.channel ?? d.method] ?? '#94A3B8'}18` }}>
            {(d.channel ?? d.method).toUpperCase()}
          </span>
          <StatusBadge status={d.status} />
        </div>
      </div>

      <div className="rounded-2xl p-4 flex justify-between items-center" style={{ background: '#0A0F1E' }}>
        <div className="flex flex-col gap-1">
          <span className="text-2xl font-black" style={{ color: '#F59E0B' }}>
            {Number(d.amount).toLocaleString()} XAF
          </span>
          <span className="text-xs" style={{ color: '#64748B' }}>
            {d.tier ? `Niveau ${d.tier} · ` : ''}{new Date(d.created_at).toLocaleString('fr-FR')}
          </span>
        </div>
        <div className="text-right">
          <p className="text-[11px] uppercase tracking-wide" style={{ color: '#64748B' }}>Provider</p>
          <p className="text-sm font-bold" style={{ color: '#CBD5E1' }}>{(d.provider ?? 'manual').toUpperCase()}</p>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-xl px-4 py-3 flex flex-col gap-1"
          style={{ background: 'rgba(56,189,248,0.06)', border: '1px solid rgba(56,189,248,0.15)' }}>
          <span className="text-xs" style={{ color: '#64748B' }}>Référence dépôt</span>
          <span className="font-mono font-bold text-sm" style={{ color: '#38BDF8' }}>{d.reference ?? '—'}</span>
        </div>
        <div className="rounded-xl px-4 py-3 flex flex-col gap-1"
          style={{ background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.15)' }}>
          <span className="text-xs" style={{ color: '#78716C' }}>Référence transaction</span>
          <span className="font-mono font-bold text-sm" style={{ color: '#F59E0B' }}>{d.transaction_ref ?? '—'}</span>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-xl px-4 py-3" style={{ background: '#0A0F1E', border: '1px solid #1E293B' }}>
          <p className="text-xs mb-1" style={{ color: '#64748B' }}>Téléphone payeur</p>
          <p className="text-sm font-semibold" style={{ color: '#F8FAFC' }}>{d.payer_phone ?? 'Non fourni'}</p>
        </div>
        <div className="rounded-xl px-4 py-3" style={{ background: '#0A0F1E', border: '1px solid #1E293B' }}>
          <p className="text-xs mb-1" style={{ color: '#64748B' }}>Code transaction</p>
          <p className="text-sm font-semibold" style={{ color: '#F8FAFC' }}>{d.transaction_code ?? 'Non fourni'}</p>
        </div>
      </div>

      <div className="rounded-xl px-4 py-3 flex flex-col gap-1"
        style={{ background: '#0A0F1E', border: '1px solid #1E293B' }}>
        <span className="text-xs" style={{ color: '#64748B' }}>Destination à vérifier</span>
        <span className="text-sm font-semibold" style={{ color: '#F8FAFC' }}>
          {d.recipient_name ?? 'GAME CHANGER'} · {d.recipient_phone ?? 'N/A'}
        </span>
        {d.submitted_at ? (
          <span className="text-xs" style={{ color: '#64748B' }}>
            Paiement signalé le {new Date(d.submitted_at).toLocaleString('fr-FR')}
          </span>
        ) : null}
      </div>

      {rejectId === d.id ? (
        <div className="flex flex-col gap-2">
          <input type="text" placeholder="Motif du rejet" value={reason}
            onChange={(e) => onReasonChange(e.target.value)}
            className="w-full px-4 py-3 rounded-xl text-sm outline-none"
            style={{ background: '#0A0F1E', border: '1px solid #EF4444', color: '#F1F5F9' }} />
          <div className="flex gap-2">
            <button onClick={onRejectConfirm} disabled={acting === d.id || !reason.trim()}
              className="flex-1 py-2 rounded-xl text-sm font-bold text-white"
              style={{ background: '#EF4444', opacity: acting === d.id ? 0.5 : 1 }}>
              Confirmer rejet
            </button>
            <button onClick={onRejectCancel}
              className="px-4 py-2 rounded-xl text-sm"
              style={{ background: '#1E293B', color: '#94A3B8' }}>
              Annuler
            </button>
          </div>
        </div>
      ) : (
        <div className="flex gap-3">
          <button onClick={onApprove} disabled={acting === d.id}
            className="flex-1 py-3 rounded-2xl font-bold text-white text-sm"
            style={{ background: 'linear-gradient(135deg,#10B981,#059669)', opacity: acting === d.id ? 0.5 : 1 }}>
            {acting === d.id ? '…' : '✅ Approuver'}
          </button>
          <button onClick={onRejectStart} disabled={acting === d.id}
            className="flex-1 py-3 rounded-2xl font-bold text-sm"
            style={{ background: 'rgba(239,68,68,0.1)', color: '#EF4444', border: '1px solid rgba(239,68,68,0.2)' }}>
            🚫 Rejeter
          </button>
        </div>
      )}
    </div>
  );
}

type WithdrawalCardProps = {
  w: PendingWithdrawal; acting: string | null; rejectId: string | null; reason: string;
  onApprove: () => void; onRejectStart: () => void;
  onRejectConfirm: () => void; onRejectCancel: () => void;
  onReasonChange: (v: string) => void;
};

function WithdrawalCard({ w, acting, rejectId, reason, onApprove, onRejectStart, onRejectConfirm, onRejectCancel, onReasonChange }: WithdrawalCardProps) {
  return (
    <div className="rounded-3xl p-5 flex flex-col gap-4" style={{ background: '#111827', border: '1px solid #1E293B' }}>
      <div className="flex items-start justify-between">
        <div>
          <p className="font-bold" style={{ color: '#F1F5F9' }}>{w.profile?.username ?? '—'}</p>
          <p className="text-xs" style={{ color: '#64748B' }}>{w.profile?.email} · {w.profile?.phone ?? 'N/A'}</p>
        </div>
        <span className="text-xs font-bold px-2 py-1 rounded-full"
          style={{ color: OPERATOR_COLOR[w.method] ?? '#94A3B8', background: `${OPERATOR_COLOR[w.method] ?? '#94A3B8'}18` }}>
          {w.method.toUpperCase()}
        </span>
      </div>

      <div className="rounded-2xl p-4" style={{ background: '#0A0F1E' }}>
        <p className="text-2xl font-black" style={{ color: '#F59E0B' }}>{Number(w.amount).toLocaleString()} XAF</p>
        <p className="text-xs mt-1" style={{ color: '#64748B' }}>{w.payout_number} · {new Date(w.created_at).toLocaleString('fr-FR')}</p>
      </div>

      {rejectId === w.id ? (
        <div className="flex flex-col gap-2">
          <input type="text" placeholder="Motif du rejet" value={reason}
            onChange={(e) => onReasonChange(e.target.value)}
            className="w-full px-4 py-3 rounded-xl text-sm outline-none"
            style={{ background: '#0A0F1E', border: '1px solid #EF4444', color: '#F1F5F9' }} />
          <div className="flex gap-2">
            <button onClick={onRejectConfirm} disabled={acting === w.id || !reason.trim()}
              className="flex-1 py-2 rounded-xl text-sm font-bold text-white"
              style={{ background: '#EF4444', opacity: acting === w.id ? 0.5 : 1 }}>
              Confirmer rejet
            </button>
            <button onClick={onRejectCancel}
              className="px-4 py-2 rounded-xl text-sm"
              style={{ background: '#1E293B', color: '#94A3B8' }}>
              Annuler
            </button>
          </div>
        </div>
      ) : (
        <div className="flex gap-3">
          <button onClick={onApprove} disabled={acting === w.id}
            className="flex-1 py-3 rounded-2xl font-bold text-white text-sm"
            style={{ background: 'linear-gradient(135deg,#10B981,#059669)', opacity: acting === w.id ? 0.5 : 1 }}>
            {acting === w.id ? '…' : '✅ Approuver'}
          </button>
          <button onClick={onRejectStart} disabled={acting === w.id}
            className="flex-1 py-3 rounded-2xl font-bold text-sm"
            style={{ background: 'rgba(239,68,68,0.1)', color: '#EF4444', border: '1px solid rgba(239,68,68,0.2)' }}>
            🚫 Rejeter
          </button>
        </div>
      )}
    </div>
  );
}
