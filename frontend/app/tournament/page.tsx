'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useStore } from '@/lib/store';
import { getSocket, disconnectSocket } from '@/lib/socket';

type CurrentTournament = {
  tournamentId: string;
  level: string;
  status: string;
  prize: number;
  mise: number;
};

type JoinedLobby = {
  tournamentId: string;
  level: string;
  prize: number;
  resumed?: boolean;
};

type LobbyUpdate = {
  players: { username: string }[];
};

type CountdownPayload = {
  seconds: number;
};

type SocketErrorPayload = {
  message: string;
};

type LiveMatch = {
  id: string;
  level: string;
  prize: number;
  status: 'waiting' | 'countdown' | 'playing';
  playerCount: number;
  activePlayers: number;
  currentRound: number;
  totalRounds: number;
  spectatorCount: number;
};

type LiveSnapshot = {
  matches: LiveMatch[];
};

const LEVELS = [
  { key: 'V1', mise: 500,   prize: 2500,  players: 6, color: '#3B82F6', locked: false },
  { key: 'V2', mise: 2000,  prize: 10000, players: 6, color: '#8B5CF6', locked: true  },
  { key: 'V3', mise: 5000,  prize: 25000, players: 6, color: '#F59E0B', locked: true  },
  { key: 'V4', mise: 10000, prize: 60000, players: 7, color: '#EF4444', locked: true  },
];

export default function TournamentPage() {
  const router   = useRouter();
  const user     = useStore((s) => s.user);
  const balance  = useStore((s) => s.balance);
  const setBalance = useStore((s) => s.setBalance);
  const hydrated = useStore((s) => s.hydrated);

  const [joining,  setJoining]  = useState<string | null>(null);
  const [error,    setError]    = useState('');
  const [lobbyInfo, setLobbyInfo] = useState<JoinedLobby | null>(null);
  const [lobbyPlayers, setLobbyPlayers] = useState<{ username: string }[]>([]);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [currentTournament, setCurrentTournament] = useState<CurrentTournament | null>(null);
  const [liveMatches, setLiveMatches] = useState<LiveMatch[]>([]);

  useEffect(() => {
    if (!hydrated) return;
    if (!user) { router.push('/login'); return; }
    api.tournament.current().then((data) => setCurrentTournament((data as CurrentTournament | null) ?? null)).catch(() => {});

    // S'abonner au live dashboard pour avoir la liste des matchs en cours
    const socket = getSocket();
    if (!socket.connected) socket.connect();
    const token = localStorage.getItem('gc_token') ?? '';

    const handleSnapshot = (data: LiveSnapshot) => setLiveMatches(data.matches ?? []);
    socket.emit('subscribe_live_dashboard', { token });
    socket.on('live_snapshot', handleSnapshot);

    return () => { socket.off('live_snapshot', handleSnapshot); };
  }, [hydrated, user, router]);

  function joinLevel(level: string, mise: number) {
    if (!user) return;
    if (balance < mise) { setError(`Solde insuffisant. Tu as ${balance} XAF, il faut ${mise} XAF`); return; }

    setError('');
    setJoining(level);
    const token = localStorage.getItem('gc_token') ?? '';
    const socket = getSocket();

    socket.connect();

    socket.once('joined', (data: JoinedLobby) => {
      setLobbyInfo(data);
      if (!data.resumed) setBalance(balance - mise);
    });

    socket.on('lobby_update', (data: LobbyUpdate) => {
      setLobbyPlayers(data.players);
    });

    socket.on('countdown', (data: CountdownPayload) => {
      setCountdown(data.seconds);
      const interval = setInterval(() => {
        setCountdown(prev => {
          if (prev === null || prev <= 1) { clearInterval(interval); return null; }
          return prev - 1;
        });
      }, 1000);
    });

    // round_start est géré dans l'useEffect ci-dessous qui se déclenche quand lobbyInfo est set

    socket.on('error', (data: SocketErrorPayload) => {
      setError(data.message);
      setJoining(null);
      disconnectSocket();
    });

    socket.on('tournament_cancelled', () => {
      setError('Tournoi annulé — remboursement en cours');
      setBalance(balance + mise);
      setJoining(null);
      setLobbyInfo(null);
      disconnectSocket();
    });

    socket.emit('join_tournament', { token, level });
  }

  // Redirection dès que le jeu démarre
  useEffect(() => {
    if (!lobbyInfo) return;
    const socket = getSocket();
    const handler = () => router.push(`/tournament/${lobbyInfo.tournamentId}`);
    socket.on('round_start', handler);
    return () => { socket.off('round_start', handler); };
  }, [lobbyInfo, router]);

  if (!hydrated || !user) return null;

  if (lobbyInfo) {
    return (
      <main className="flex flex-col items-center justify-center min-h-screen px-4 pt-16 pb-24">
        <div className="w-full max-w-sm text-center">
          <div className="text-5xl mb-4 animate-pulse">⏳</div>
          <h2 className="text-xl font-black mb-1" style={{ color: '#F1F5F9' }}>
            Salle {lobbyInfo.level} — Attente
          </h2>
          <p className="text-sm mb-6" style={{ color: '#64748B' }}>
            Gain : <span style={{ color: '#F59E0B', fontWeight: 'bold' }}>{lobbyInfo.prize.toLocaleString()} XAF</span>
          </p>

          <div className="flex flex-col gap-2 mb-6">
            {lobbyPlayers.map((p, i) => (
              <div key={i} className="rounded-xl px-4 py-3 flex items-center gap-3"
                style={{ background: '#111827', border: '1px solid #1E293B' }}>
                <span className="text-lg">👤</span>
                <span style={{ color: '#F1F5F9' }}>{p.username}</span>
                {i === 0 && <span className="ml-auto text-xs" style={{ color: '#3B82F6' }}>Toi</span>}
              </div>
            ))}
            {Array.from({ length: Math.max(0, 6 - lobbyPlayers.length) }).map((_, i) => (
              <div key={`empty-${i}`} className="rounded-xl px-4 py-3 flex items-center gap-3"
                style={{ background: '#0A0F1E', border: '1px dashed #1E293B' }}>
                <span className="text-lg opacity-30">👤</span>
                <span className="text-sm" style={{ color: '#1E293B' }}>En attente...</span>
              </div>
            ))}
          </div>

          {countdown !== null && (
            <div className="text-center">
              <p className="text-sm mb-1" style={{ color: '#94A3B8' }}>Départ dans</p>
              <p className="text-5xl font-black" style={{ color: '#3B82F6' }}>{countdown}</p>
            </div>
          )}

          <button onClick={() => { disconnectSocket(); setLobbyInfo(null); setJoining(null); }}
            className="mt-6 text-sm px-4 py-2 rounded-xl" style={{ background: '#1E293B', color: '#64748B' }}>
            Quitter le lobby
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="flex flex-col min-h-screen px-4 pt-20 pb-24">
      <div className="mb-6">
        <h1 className="text-2xl font-black" style={{ color: '#F1F5F9' }}>Tournois</h1>
        <p className="text-sm" style={{ color: '#64748B' }}>Quiz · Calcul Flash · Ordre Chronologique · Prédiction · Devinettes · Memory · Réflexe</p>
      </div>

      {currentTournament && (
        <button
          onClick={() => router.push(`/tournament/${currentTournament.tournamentId}`)}
          className="mb-4 w-full rounded-2xl p-4 text-left"
          style={{ background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.3)' }}
        >
          <p className="font-bold" style={{ color: '#F1F5F9' }}>Reprendre la partie en cours</p>
          <p className="text-xs" style={{ color: '#60A5FA' }}>{currentTournament.level} · {currentTournament.status}</p>
        </button>
      )}

      <div
        className="mb-6 rounded-3xl p-4"
        style={{ background: 'rgba(168,85,247,0.08)', border: '1px solid rgba(168,85,247,0.22)' }}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-bold" style={{ color: '#F1F5F9' }}>
              Regarder les tournois en direct sans miser
            </p>
            <p className="text-xs mt-1" style={{ color: '#94A3B8' }}>
              Ouvre un match live en mode spectateur. Aucun débit de solde, aucun pari.
            </p>
          </div>
          <span
            className="text-[10px] px-2 py-1 rounded-full font-bold whitespace-nowrap"
            style={{ background: 'rgba(168,85,247,0.18)', color: '#C084FC' }}
          >
            Mode spectateur
          </span>
        </div>
      </div>

      {liveMatches.length > 0 && (
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-3">
            <h2 className="font-bold text-sm" style={{ color: '#94A3B8' }}>Matchs en direct</h2>
            <span className="text-[10px] px-2 py-0.5 rounded-full font-bold"
              style={{ background: 'rgba(239,68,68,0.12)', color: '#F87171' }}>LIVE</span>
          </div>
          <div className="flex flex-col gap-3">
            {liveMatches.map((match) => (
              <div key={match.id} className="rounded-2xl p-4"
                style={{ background: '#111827', border: '1px solid #1E293B' }}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full"
                      style={{
                        background: match.status === 'playing' ? 'rgba(239,68,68,0.15)' : 'rgba(245,158,11,0.12)',
                        color: match.status === 'playing' ? '#F87171' : '#F59E0B',
                      }}>
                      {match.status === 'playing' ? `Round ${match.currentRound}/${match.totalRounds}` : match.status === 'countdown' ? 'Départ imminent' : 'En attente'}
                    </span>
                    <span className="text-xs font-bold" style={{ color: '#F1F5F9' }}>{match.level}</span>
                  </div>
                  <span className="text-xs" style={{ color: '#64748B' }}>
                    {match.activePlayers}/{match.playerCount} joueurs
                    {match.spectatorCount > 0 ? ` · ${match.spectatorCount} 👁` : ''}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-bold" style={{ color: '#F59E0B' }}>
                    {match.prize.toLocaleString()} XAF
                  </span>
                  <button
                    onClick={() => router.push(`/tournament/${match.id}/spectate`)}
                    className="px-4 py-2 rounded-xl text-xs font-bold"
                    style={{ background: 'rgba(168,85,247,0.15)', color: '#A855F7', border: '1px solid rgba(168,85,247,0.3)' }}>
                    👁 Regarder sans miser
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div className="mb-4 p-3 rounded-xl text-sm text-center" style={{ background: 'rgba(239,68,68,0.1)', color: '#EF4444' }}>
          {error}
        </div>
      )}

      <div className="flex flex-col gap-4">
        {LEVELS.map((lvl) => (
          <div key={lvl.key} className="rounded-3xl p-5"
            style={{ background: '#111827', border: `1px solid ${lvl.locked ? '#1E293B' : lvl.color + '40'}`,
              opacity: lvl.locked ? 0.5 : 1 }}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <span className="text-xs font-bold px-2 py-1 rounded-full"
                  style={{ background: lvl.color + '20', color: lvl.color }}>
                  {lvl.key}
                </span>
                {lvl.locked && <span className="ml-2 text-xs" style={{ color: '#475569' }}>🔒 Bientôt</span>}
              </div>
              <span className="text-xs" style={{ color: '#64748B' }}>{lvl.players} joueurs</span>
            </div>

            <div className="flex justify-between mb-4">
              <div>
                <p className="text-xs" style={{ color: '#64748B' }}>Mise</p>
                <p className="text-xl font-black" style={{ color: '#F1F5F9' }}>{lvl.mise.toLocaleString()} XAF</p>
              </div>
              <div className="text-right">
                <p className="text-xs" style={{ color: '#64748B' }}>Gain</p>
                <p className="text-xl font-black" style={{ color: '#F59E0B' }}>{lvl.prize.toLocaleString()} XAF</p>
              </div>
            </div>

            <div className="flex gap-2 mb-4 text-xs" style={{ color: '#475569' }}>
              {['🎯 Quiz', '⚡ Réflexe', '🔢 Prédiction', '🧩 Devinettes'].map(g => (
                <span key={g} className="px-2 py-1 rounded-lg" style={{ background: '#0A0F1E' }}>{g}</span>
              ))}
            </div>

            <button
              onClick={() => !lvl.locked && joinLevel(lvl.key, lvl.mise)}
              disabled={lvl.locked || joining !== null}
              className="w-full py-3 rounded-2xl font-bold text-white text-sm transition-opacity"
              style={{ background: lvl.locked ? '#1E293B' : `linear-gradient(135deg, ${lvl.color}, ${lvl.color}cc)`,
                opacity: joining === lvl.key ? 0.6 : 1,
                boxShadow: lvl.locked ? 'none' : `0 0 20px ${lvl.color}40` }}>
              {joining === lvl.key ? 'Connexion...' : lvl.locked ? 'Bientôt disponible' : `Jouer — ${lvl.mise} XAF`}
            </button>
          </div>
        ))}
      </div>
    </main>
  );
}
