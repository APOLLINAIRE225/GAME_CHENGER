'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useStore } from '@/lib/store';
import { getSocket } from '@/lib/socket';

type Deposit = {
  id: string;
  amount: number;
  method: string;
  tier: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
};

type WalletTransaction = {
  id: string;
  type: string;
  direction: 'credit' | 'debit';
  amount: number;
  balance_after: number;
  description: string | null;
  created_at: string;
};

type MatchHistory = {
  id: string;
  level: string;
  mise: number;
  prize: number;
  score: number;
  rank: number;
  result: 'win' | 'loss';
  created_at: string;
};

type LiveFeedItem = {
  id: string;
  type: 'join' | 'tournament_start' | 'winner';
  message: string;
  amount?: number;
  createdAt: string;
};

type LiveSnapshot = {
  stats: {
    activeMatches: number;
    queuedMatches: number;
    activePlayers: number;
    livePayout: number;
  };
  matches: {
    id: string;
    level: string;
    prize: number;
    status: 'waiting' | 'countdown' | 'playing';
    playerCount: number;
    activePlayers: number;
    currentRound: number;
    totalRounds: number;
  }[];
  recentWinners: {
    message: string;
    amount: number;
    createdAt: string;
  }[];
  feed: LiveFeedItem[];
};

const METHOD_LABEL: Record<string, string> = {
  mtn: 'MTN', moov: 'MOOV', orange: 'Orange', stripe: 'Carte',
};
const STATUS_STYLE: Record<string, { color: string; bg: string; label: string }> = {
  initiated: { color: '#60A5FA', bg: 'rgba(96,165,250,0.1)', label: 'À payer' },
  pending:  { color: '#F59E0B', bg: 'rgba(245,158,11,0.1)',  label: 'En attente' },
  pending_verification: { color: '#F59E0B', bg: 'rgba(245,158,11,0.1)', label: 'Vérification' },
  approved: { color: '#10B981', bg: 'rgba(16,185,129,0.1)',  label: 'Approuvé'   },
  rejected: { color: '#EF4444', bg: 'rgba(239,68,68,0.1)',   label: 'Rejeté'     },
  cancelled: { color: '#94A3B8', bg: 'rgba(148,163,184,0.1)', label: 'Annulé' },
  expired: { color: '#F97316', bg: 'rgba(249,115,22,0.1)', label: 'Expiré' },
};

export default function DashboardPage() {
  const router  = useRouter();
  const user    = useStore((s) => s.user);
  const balance = useStore((s) => s.balance);
  const setBalance = useStore((s) => s.setBalance);
  const hydrated = useStore((s) => s.hydrated);

  const [deposits, setDeposits] = useState<Deposit[]>([]);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [matches, setMatches] = useState<MatchHistory[]>([]);
  const [liveSnapshot, setLiveSnapshot] = useState<LiveSnapshot | null>(null);
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    if (!hydrated) return;
    if (!user) { router.push('/login'); return; }
    Promise.all([
      api.wallet.balance() as Promise<{ balance: number }>,
      api.deposit.history() as Promise<Deposit[]>,
      api.wallet.transactions() as Promise<WalletTransaction[]>,
      api.wallet.matches() as Promise<MatchHistory[]>,
    ]).then(([w, d, t, m]) => {
      setBalance(w.balance);
      setDeposits(d);
      setTransactions(t);
      setMatches(m);
    }).finally(() => setLoading(false));
  }, [hydrated, user, router, setBalance]);

  useEffect(() => {
    if (!hydrated || !user) return;

    const socket = getSocket();
    if (!socket.connected) socket.connect();
    const token = localStorage.getItem('gc_token') ?? '';

    const handleSnapshot = (data: LiveSnapshot) => setLiveSnapshot(data);
    const handleFeed = (item: LiveFeedItem) => {
      setLiveSnapshot((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          feed: [item, ...prev.feed.filter((entry) => entry.id !== item.id)].slice(0, 12),
        };
      });
    };

    socket.emit('subscribe_live_dashboard', { token });
    socket.on('live_snapshot', handleSnapshot);
    socket.on('live_feed', handleFeed);

    return () => {
      socket.off('live_snapshot', handleSnapshot);
      socket.off('live_feed', handleFeed);
    };
  }, [hydrated, user]);

  if (!hydrated || !user) return null;

  return (
    <main className="flex flex-col min-h-screen px-4 pt-20 pb-24">
      <section className="mb-8">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="font-black" style={{ color: '#F1F5F9' }}>Dashboard Live</h2>
            <p className="text-xs" style={{ color: '#64748B' }}>Activité temps réel du réseau</p>
          </div>
          <span className="text-xs px-2 py-1 rounded-full" style={{ background: 'rgba(239,68,68,0.12)', color: '#F87171' }}>
            LIVE
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <LiveStatCard label="Matchs live" value={liveSnapshot?.stats.activeMatches ?? 0} accent="#EF4444" />
          <LiveStatCard label="En file" value={liveSnapshot?.stats.queuedMatches ?? 0} accent="#F59E0B" />
          <LiveStatCard label="Joueurs actifs" value={liveSnapshot?.stats.activePlayers ?? 0} accent="#10B981" />
          <LiveStatCard label="Gains live" value={`${(liveSnapshot?.stats.livePayout ?? 0).toLocaleString()} XAF`} accent="#3B82F6" />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-3xl p-4" style={{ background: '#111827', border: '1px solid #1E293B' }}>
            <p className="text-sm font-bold mb-3" style={{ color: '#F1F5F9' }}>Matchs en cours</p>
            <div className="flex flex-col gap-3">
              {(liveSnapshot?.matches.length ?? 0) === 0 ? (
                <p className="text-sm" style={{ color: '#64748B' }}>Aucun match actif pour le moment</p>
              ) : liveSnapshot?.matches.map((match) => (
                <div key={match.id} className="rounded-2xl p-4" style={{ background: '#0A0F1E', border: '1px solid #1E293B' }}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold" style={{ color: '#F8FAFC' }}>{match.level}</span>
                    <span className="text-xs px-2 py-1 rounded-full" style={{
                      background: match.status === 'playing' ? 'rgba(16,185,129,0.15)' : match.status === 'countdown' ? 'rgba(245,158,11,0.15)' : 'rgba(59,130,246,0.15)',
                      color: match.status === 'playing' ? '#10B981' : match.status === 'countdown' ? '#F59E0B' : '#60A5FA',
                    }}>
                      {match.status === 'playing' ? 'En jeu' : match.status === 'countdown' ? 'Départ' : 'Attente'}
                    </span>
                  </div>
                  <p className="text-xs mb-1" style={{ color: '#64748B' }}>
                    {match.playerCount} joueurs · {match.activePlayers} connectés · gain {match.prize.toLocaleString()} XAF
                  </p>
                  <p className="text-xs" style={{ color: '#94A3B8' }}>
                    {match.status === 'playing' ? `Round ${match.currentRound}/${match.totalRounds}` : 'Lobby en préparation'}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl p-4" style={{ background: '#111827', border: '1px solid #1E293B' }}>
            <p className="text-sm font-bold mb-3" style={{ color: '#F1F5F9' }}>Live Feed</p>
            <div className="flex flex-col gap-3 max-h-96 overflow-auto pr-1">
              {(liveSnapshot?.feed.length ?? 0) === 0 ? (
                <p className="text-sm" style={{ color: '#64748B' }}>Le feed se remplira dès les prochaines parties.</p>
              ) : liveSnapshot?.feed.map((item) => (
                <div key={item.id} className="rounded-2xl px-4 py-3" style={{ background: '#0A0F1E', border: '1px solid #1E293B' }}>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm" style={{ color: '#F8FAFC' }}>{item.message}</span>
                    <span className="text-[11px] whitespace-nowrap" style={{ color: '#64748B' }}>
                      {new Date(item.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Carte solde */}
      <div
        className="rounded-3xl p-6 mb-6 relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #1D4ED8, #3B82F6)' }}
      >
        <div
          className="absolute -top-8 -right-8 w-32 h-32 rounded-full opacity-20"
          style={{ background: '#fff' }}
        />
        <p className="text-sm mb-1 opacity-80" style={{ color: '#BFDBFE' }}>
          Solde disponible
        </p>
        <p className="text-4xl font-black text-white">
          {balance.toLocaleString()} <span className="text-lg font-normal opacity-70">XAF</span>
        </p>
        <p className="text-xs mt-2 opacity-60 text-white">Bonjour, {user.username} 👋</p>
      </div>

      {/* Actions rapides */}
      <div className="grid grid-cols-2 gap-3 mb-8">
        <Link
          href="/deposit"
          className="rounded-2xl p-4 flex flex-col gap-2 border"
          style={{ background: '#111827', borderColor: '#1E293B' }}
        >
          <span className="text-2xl">💰</span>
          <span className="font-bold text-sm" style={{ color: '#F1F5F9' }}>Faire un dépôt</span>
          <span className="text-xs" style={{ color: '#64748B' }}>MTN · MOOV · Orange · Carte</span>
        </Link>

        <Link
          href="/withdraw"
          className="rounded-2xl p-4 flex flex-col gap-2 border text-left"
          style={{
            background: 'rgba(245,158,11,0.08)',
            borderColor: '#F59E0B',
            boxShadow: '0 0 16px rgba(245,158,11,0.15)',
          }}
        >
          <span className="text-2xl">📤</span>
          <span className="font-bold text-sm" style={{ color: '#F1F5F9' }}>Retirer mes gains</span>
          <span className="text-xs" style={{ color: '#FCD34D' }}>MTN · MOOV · Orange</span>
        </Link>
      </div>

      <h2 className="font-bold mb-3" style={{ color: '#94A3B8' }}>
        Historique wallet
      </h2>

      {loading ? null : transactions.length === 0 ? (
        <div className="rounded-2xl p-6 mb-8" style={{ background: '#111827', border: '1px solid #1E293B' }}>
          <p style={{ color: '#64748B' }}>Aucun mouvement pour l&apos;instant</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3 mb-8">
          {transactions.slice(0, 6).map((tx) => (
            <div key={tx.id} className="rounded-2xl p-4 flex items-center justify-between" style={{ background: '#111827', border: '1px solid #1E293B' }}>
              <div>
                <p className="text-sm font-bold" style={{ color: '#F1F5F9' }}>{tx.description ?? tx.type}</p>
                <p className="text-xs" style={{ color: '#64748B' }}>{new Date(tx.created_at).toLocaleString('fr-FR')}</p>
              </div>
              <div className="text-right">
                <p className="font-bold" style={{ color: tx.direction === 'credit' ? '#10B981' : '#EF4444' }}>
                  {tx.direction === 'credit' ? '+' : '-'}{Number(tx.amount).toLocaleString()} XAF
                </p>
                <p className="text-xs" style={{ color: '#64748B' }}>Solde: {Number(tx.balance_after).toLocaleString()} XAF</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <h2 className="font-bold mb-3" style={{ color: '#94A3B8' }}>
        Dernières parties
      </h2>

      {loading ? null : matches.length === 0 ? (
        <div className="rounded-2xl p-6 mb-8" style={{ background: '#111827', border: '1px solid #1E293B' }}>
          <p style={{ color: '#64748B' }}>Aucun tournoi joué pour l&apos;instant</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3 mb-8">
          {matches.slice(0, 5).map((match) => (
            <div key={match.id} className="rounded-2xl p-4 flex items-center justify-between" style={{ background: '#111827', border: '1px solid #1E293B' }}>
              <div>
                <p className="font-bold" style={{ color: '#F1F5F9' }}>
                  {match.level} · Rang #{match.rank}
                </p>
                <p className="text-xs" style={{ color: '#64748B' }}>
                  Mise {Number(match.mise).toLocaleString()} XAF · Score {match.score}
                </p>
              </div>
              <div className="text-right">
                <p className="font-bold" style={{ color: match.result === 'win' ? '#10B981' : '#EF4444' }}>
                  {match.result === 'win' ? `+${Number(match.prize).toLocaleString()}` : 'Perdu'}
                </p>
                <p className="text-xs" style={{ color: '#64748B' }}>{new Date(match.created_at).toLocaleDateString('fr-FR')}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Historique dépôts */}
      <h2 className="font-bold mb-3" style={{ color: '#94A3B8' }}>
        Historique des dépôts
      </h2>

      {loading ? (
        <div className="flex justify-center py-8">
          <div className="w-6 h-6 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
        </div>
      ) : deposits.length === 0 ? (
        <div
          className="rounded-2xl p-8 text-center"
          style={{ background: '#111827', border: '1px solid #1E293B' }}
        >
          <p className="text-4xl mb-2">📭</p>
          <p style={{ color: '#64748B' }}>Aucun dépôt pour l&apos;instant</p>
          <Link href="/deposit" className="text-sm mt-2 inline-block" style={{ color: '#3B82F6' }}>
            Faire mon premier dépôt →
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {deposits.map((d) => {
            const s = STATUS_STYLE[d.status] ?? { color: '#94A3B8', bg: 'rgba(148,163,184,0.1)', label: d.status };
            return (
              <div
                key={d.id}
                className="rounded-2xl p-4 flex items-center justify-between"
                style={{ background: '#111827', border: '1px solid #1E293B' }}
              >
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm" style={{ color: '#F1F5F9' }}>
                      {Number(d.amount).toLocaleString()} XAF
                    </span>
                    <span
                      className="text-xs px-2 py-0.5 rounded-full font-medium"
                      style={{ color: s.color, background: s.bg }}
                    >
                      {s.label}
                    </span>
                  </div>
                  <span className="text-xs" style={{ color: '#475569' }}>
                    {METHOD_LABEL[d.method] ?? d.method}
                    {d.tier ? ` · ${d.tier}` : ''}
                    {' · '}
                    {new Date(d.created_at).toLocaleDateString('fr-FR')}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}

function LiveStatCard({ label, value, accent }: { label: string; value: string | number; accent: string }) {
  return (
    <div className="rounded-2xl p-4" style={{ background: '#111827', border: `1px solid ${accent}30` }}>
      <p className="text-xs mb-1" style={{ color: '#64748B' }}>{label}</p>
      <p className="text-xl font-black" style={{ color: accent }}>{value}</p>
    </div>
  );
}
