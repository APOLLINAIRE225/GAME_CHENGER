'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from '@/lib/store';
import { getSocket, disconnectSocket } from '@/lib/socket';

// ─── Types (identiques à la page jeu) ───────────────────────────────────────

type Phase =
  | 'connecting'
  | 'waiting'
  | 'round_start'
  | 'quiz' | 'quiz_result'
  | 'calcul_flash' | 'calcul_flash_result'
  | 'chronology' | 'chronology_result'
  | 'reflexe_ready' | 'reflexe_go' | 'reflexe_result'
  | 'prediction' | 'prediction_result'
  | 'devinette' | 'devinette_solved'
  | 'memory_show' | 'memory_input' | 'memory_result'
  | 'round_end'
  | 'game_over'
  | 'error';

interface Player { username: string; score: number; rank?: number }

interface SpectateJoined {
  tournamentId: string; level: string; prize: number; status: string;
  currentRound: number; totalRounds: number;
  players: Player[];
}

interface SpectatorAnswerReveal {
  id: string;
  phase: 'quiz' | 'prediction' | 'calcul_flash' | 'chronology' | 'devinette' | 'memory' | 'reflexe';
  username: string;
  value: string;
  createdAt: string;
}

export default function SpectatePage() {
  const router   = useRouter();
  const user     = useStore((s) => s.user);
  const hydrated = useStore((s) => s.hydrated);

  const [phase,       setPhase]      = useState<Phase>('connecting');
  const [errorMsg,    setErrorMsg]   = useState('');
  const [meta,        setMeta]       = useState<SpectateJoined | null>(null);
  const [scores,      setScores]     = useState<Player[]>([]);
  const [roundInfo,   setRoundInfo]  = useState<{ round: number; totalRounds: number; type: string } | null>(null);
  const [timeLeft,    setTimeLeft]   = useState(0);
  const [toast,       setToast]      = useState('');
  const [liveAnswers, setLiveAnswers] = useState<SpectatorAnswerReveal[]>([]);

  // Quiz
  const [question,    setQuestion]   = useState<{ text: string; options: string[]; number: number; total: number } | null>(null);
  const [correctAns,  setCorrectAns] = useState<string | null>(null);

  // Calcul Flash
  const [calcul,      setCalcul]     = useState<{ expression: string; number: number; total: number } | null>(null);
  const [calculResult, setCalculResult] = useState<{ expression: string; correctAnswer: number; answers: { username: string; answer: number | null; correct: boolean }[] } | null>(null);

  // Chronology
  const [chronology,  setChronology] = useState<{ title: string; number: number; total: number; events: { id: string; label: string }[] } | null>(null);
  const [chronoResult, setChronoResult] = useState<{ correctOrder: { label: string; year: number }[]; results: { username: string; correctPositions: number; total: number; perfect: boolean; score: number }[] } | null>(null);

  // Prediction
  const [predResult, setPredResult] = useState<{ secretNumber: number; closest?: { username: string; number: number }; predictions?: { username: string; number: number; distance: number }[]; scores: Player[] } | null>(null);

  // Devinette
  const [devinette, setDevinette] = useState<{ text: string; hint?: string | null; number: number; total: number } | null>(null);

  // Réflexe
  const [reflexResult, setReflexResult] = useState<{ winner: string | null; reactionTime: number | null; falseStarts: string[] } | null>(null);

  // Memory
  const [memShow,    setMemShow]    = useState<string[]>([]);
  const [memSubRound,setMemSubRound]= useState(1);
  const [memTotalSub,setMemTotalSub]= useState(3);
  const [memResult,  setMemResult]  = useState<{ sequence?: { emoji: string }[]; results: { username: string; score: number; correct: number; total: number }[] } | null>(null);

  // Round / Game end
  const [roundEnd, setRoundEnd] = useState<{ round: number; ranking: Player[] } | null>(null);
  const [gameOver, setGameOver] = useState<{ ranking: Player[]; winner?: { username: string; prize: number } } | null>(null);

  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function startTimer(seconds: number) {
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    setTimeLeft(seconds);
    timerIntervalRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
          timerIntervalRef.current = null;
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }

  function showToast(msg: string) { setToast(msg); setTimeout(() => setToast(''), 3000); }

  useEffect(() => {
    if (!hydrated) return;
    if (!user) { router.push('/login'); return; }

    const socket = getSocket();
    const token = localStorage.getItem('gc_token') ?? '';
    const parts = window.location.pathname.split('/');
    const tournamentId = parts[parts.length - 2]; // /tournament/[id]/spectate

    function doSpectate() {
      socket.emit('spectate_tournament', { token, tournamentId });
    }

    if (socket.connected) {
      doSpectate();
    } else {
      socket.once('connect', doSpectate);
      socket.connect();
    }

    socket.on('spectate_joined', (data: SpectateJoined) => {
      setMeta(data);
      setScores(data.players.sort((a, b) => b.score - a.score));
      setLiveAnswers([]);
      setPhase('waiting');
    });

    socket.on('spectator_answer_snapshot', (data: SpectatorAnswerReveal[]) => {
      setLiveAnswers(data ?? []);
    });

    socket.on('spectator_answer_reveal', (data: SpectatorAnswerReveal) => {
      setLiveAnswers((prev) => [...prev, data].slice(-12));
    });

    socket.on('spectate_error', (data: { message: string }) => {
      setErrorMsg(data.message);
      setPhase('error');
    });

    socket.on('round_start', (data: { round: number; totalRounds: number; type: string }) => {
      setRoundInfo(data);
      setCorrectAns(null);
      setCalculResult(null);
      setChronoResult(null);
      setPredResult(null);
      setReflexResult(null);
      setLiveAnswers([]);
      setPhase('round_start');
    });

    socket.on('question', (data: { text: string; options: string[]; number: number; total: number; duration: number }) => {
      setQuestion(data);
      setCorrectAns(null);
      setPhase('quiz');
      startTimer(data.duration);
    });

    socket.on('question_result', (data: { correctAnswer: string; scores: Player[] }) => {
      setCorrectAns(data.correctAnswer);
      setScores(data.scores.sort((a, b) => b.score - a.score));
      setPhase('quiz_result');
    });

    socket.on('calcul_flash', (data: { expression: string; number: number; total: number; duration: number }) => {
      setCalcul(data);
      setCalculResult(null);
      setPhase('calcul_flash');
      startTimer(data.duration);
    });

    socket.on('calcul_flash_result', (data: typeof calculResult) => {
      setCalculResult(data);
      setPhase('calcul_flash_result');
    });

    socket.on('chronology_start', (data: { title: string; number: number; total: number; events: { id: string; label: string }[]; duration: number }) => {
      setChronology(data);
      setChronoResult(null);
      setPhase('chronology');
      startTimer(data.duration);
    });

    socket.on('chronology_result', (data: typeof chronoResult) => {
      setChronoResult(data);
      setPhase('chronology_result');
    });

    socket.on('prediction_start', (data: { duration: number }) => {
      setPredResult(null);
      setPhase('prediction');
      startTimer(data.duration);
    });

    socket.on('prediction_result', (data: typeof predResult) => {
      setPredResult(data);
      if (data?.scores) setScores(data.scores.sort((a, b) => b.score - a.score));
      setPhase('prediction_result');
    });

    socket.on('devinette', (data: { text: string; hint?: string | null; number: number; total: number; duration: number }) => {
      setDevinette(data);
      setPhase('devinette');
      startTimer(data.duration);
    });

    socket.on('devinette_solved', (data: { winner: string; answer: string; scores: Player[] }) => {
      setScores(data.scores.sort((a, b) => b.score - a.score));
      showToast(`🏆 ${data.winner} a trouvé ! Réponse : ${data.answer}`);
      setPhase('devinette_solved');
    });

    socket.on('devinette_timeout', (data: { answer: string }) => {
      showToast(`⏰ Temps écoulé ! Réponse : ${data.answer}`);
      setPhase('devinette_solved');
    });

    socket.on('reflexe_ready', () => {
      setReflexResult(null);
      setPhase('reflexe_ready');
    });

    socket.on('reflexe_go', (data: { duration: number }) => {
      setPhase('reflexe_go');
      startTimer(data.duration);
    });

    socket.on('reflexe_result', (data: { winner: string | null; reactionTime: number | null; falseStarts: string[]; scores: Player[] }) => {
      setReflexResult(data);
      setScores(data.scores.sort((a, b) => b.score - a.score));
      setPhase('reflexe_result');
    });

    socket.on('memory_show', (data: { sequence: string[]; subRound: number; totalSub: number }) => {
      setMemShow(data.sequence);
      setMemSubRound(data.subRound);
      setMemTotalSub(data.totalSub);
      setMemResult(null);
      setPhase('memory_show');
    });

    socket.on('memory_input', (data: { duration: number }) => {
      setPhase('memory_input');
      startTimer(data.duration);
    });

    socket.on('memory_result', (data: typeof memResult) => {
      setMemResult(data);
      if (data?.results) setScores(data.results.map(r => ({ username: r.username, score: r.score })));
      setPhase('memory_result');
    });

    socket.on('round_end', (data: { round: number; ranking: Player[] }) => {
      setRoundEnd(data);
      setScores(data.ranking);
      setPhase('round_end');
    });

    socket.on('game_over', (data: { ranking: Player[]; winner?: { username: string; prize: number } }) => {
      setGameOver(data);
      setScores(data.ranking);
      setPhase('game_over');
    });

    return () => {
      socket.off('connect', doSpectate);
      socket.off('spectate_joined');
      socket.off('spectator_answer_snapshot');
      socket.off('spectator_answer_reveal');
      socket.off('spectate_error');
      socket.off('round_start');
      socket.off('question');
      socket.off('question_result');
      socket.off('calcul_flash');
      socket.off('calcul_flash_result');
      socket.off('chronology_start');
      socket.off('chronology_result');
      socket.off('prediction_start');
      socket.off('prediction_result');
      socket.off('devinette');
      socket.off('devinette_solved');
      socket.off('devinette_timeout');
      socket.off('reflexe_ready');
      socket.off('reflexe_go');
      socket.off('reflexe_result');
      socket.off('memory_show');
      socket.off('memory_input');
      socket.off('memory_result');
      socket.off('round_end');
      socket.off('game_over');
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [hydrated, user, router]);

  if (!hydrated || !user) return null;

  return (
    <main className="flex flex-col min-h-screen px-4 pt-16 pb-8 relative">

      {/* Toast */}
      {toast && (
        <div className="fixed top-16 left-4 right-4 z-50 py-3 px-4 rounded-2xl text-sm font-bold text-center"
          style={{ background: '#1a2235', border: '1px solid #1E293B', color: '#F1F5F9' }}>
          {toast}
        </div>
      )}

      {/* Badge spectateur + header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold px-3 py-1 rounded-full"
            style={{ background: 'rgba(168,85,247,0.15)', color: '#A855F7', border: '1px solid rgba(168,85,247,0.3)' }}>
            👁 SPECTATEUR
          </span>
          {meta && (
            <span className="text-xs" style={{ color: '#64748B' }}>
              {meta.level} · {meta.prize.toLocaleString()} XAF
            </span>
          )}
        </div>
        <button
          onClick={() => { disconnectSocket(); router.push('/tournament'); }}
          className="px-3 py-1.5 rounded-xl text-xs font-semibold"
          style={{ background: '#1E293B', color: '#94A3B8' }}>
          Quitter
        </button>
      </div>

      <div
        className="mb-4 rounded-2xl px-4 py-3"
        style={{ background: 'rgba(168,85,247,0.08)', border: '1px solid rgba(168,85,247,0.2)' }}
      >
        <p className="text-xs font-semibold" style={{ color: '#E9D5FF' }}>
          Tu regardes ce tournoi en direct sans miser.
        </p>
        <p className="text-xs mt-1" style={{ color: '#94A3B8' }}>
          Ce mode est 100% spectateur: aucun pari et aucun prélèvement sur le solde.
        </p>
      </div>

      {/* Round info bar */}
      {roundInfo && phase !== 'connecting' && phase !== 'error' && (
        <div className="flex items-center justify-between mb-3 px-1">
          <span className="text-xs" style={{ color: '#64748B' }}>
            Round {roundInfo.round} / {roundInfo.totalRounds}
          </span>
          {timeLeft > 0 && (
            <span className="text-sm font-bold" style={{ color: timeLeft > 5 ? '#94A3B8' : '#EF4444' }}>
              ⏱ {timeLeft}s
            </span>
          )}
        </div>
      )}

      {liveAnswers.length > 0 && (
        <div className="mb-4 rounded-3xl p-4" style={{ background: '#111827', border: '1px solid #1E293B' }}>
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-bold" style={{ color: '#C084FC' }}>Réponses instantanées</p>
            <span className="text-[10px]" style={{ color: '#64748B' }}>
              {PHASE_LABEL[liveAnswers[liveAnswers.length - 1]?.phase] ?? 'Live'}
            </span>
          </div>
          <div className="flex flex-col gap-2">
            {liveAnswers.slice().reverse().map((entry) => (
              <div
                key={entry.id}
                className="rounded-2xl px-4 py-3"
                style={{ background: '#0A0F1E', border: '1px solid #1E293B' }}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold" style={{ color: '#F1F5F9' }}>{entry.username}</span>
                  <span className="text-[10px]" style={{ color: '#64748B' }}>
                    {new Date(entry.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                </div>
                <p className="text-xs mt-1 break-words" style={{ color: '#CBD5E1' }}>{entry.value}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Connecting ── */}
      {phase === 'connecting' && (
        <div className="flex-1 flex flex-col items-center justify-center gap-4">
          <div className="w-10 h-10 rounded-full border-2 border-purple-500 border-t-transparent animate-spin" />
          <p style={{ color: '#94A3B8' }}>Connexion au match en cours...</p>
        </div>
      )}

      {/* ── Error ── */}
      {phase === 'error' && (
        <div className="flex-1 flex flex-col items-center justify-center gap-4">
          <div className="text-5xl">😕</div>
          <p className="font-bold" style={{ color: '#F1F5F9' }}>Match introuvable</p>
          <p className="text-sm text-center" style={{ color: '#64748B' }}>{errorMsg}</p>
          <button onClick={() => router.push('/tournament')}
            className="px-6 py-3 rounded-2xl font-bold text-white mt-2"
            style={{ background: 'linear-gradient(135deg,#3B82F6,#1D4ED8)' }}>
            Voir les tournois
          </button>
        </div>
      )}

      {/* ── Waiting (connecté, pas encore de round) ── */}
      {phase === 'waiting' && meta && (
        <div className="flex-1 flex flex-col gap-4">
          <div className="rounded-3xl p-5 text-center" style={{ background: '#111827', border: '1px solid #1E293B' }}>
            <div className="text-4xl mb-2">⏳</div>
            <p className="font-bold" style={{ color: '#F1F5F9' }}>
              {meta.status === 'waiting' ? 'En attente de joueurs...' : 'Match en cours'}
            </p>
            <p className="text-xs mt-1" style={{ color: '#64748B' }}>
              {meta.players.length} joueur{meta.players.length > 1 ? 's' : ''} · {meta.prize.toLocaleString()} XAF en jeu
            </p>
          </div>
          {meta.players.length > 0 && <ScoreBar scores={scores} label="Joueurs" />}
        </div>
      )}

      {/* ── Round Start ── */}
      {phase === 'round_start' && roundInfo && (
        <div className="flex-1 flex items-center justify-center flex-col gap-3">
          <p className="text-sm" style={{ color: '#94A3B8' }}>Round {roundInfo.round} / {roundInfo.totalRounds}</p>
          <div className="text-6xl">
            {ROUND_EMOJI[roundInfo.type] ?? '🎮'}
          </div>
          <h2 className="text-2xl font-black" style={{ color: '#F1F5F9' }}>
            {ROUND_LABEL[roundInfo.type] ?? roundInfo.type}
          </h2>
          <ScoreBar scores={scores} />
        </div>
      )}

      {/* ── Quiz ── */}
      {(phase === 'quiz' || phase === 'quiz_result') && question && (
        <div className="flex-1 flex flex-col gap-4">
          <p className="text-xs" style={{ color: '#64748B' }}>Question {question.number}/{question.total}</p>
          <div className="rounded-2xl p-5" style={{ background: '#111827', border: '1px solid #1E293B' }}>
            <p className="text-base font-semibold" style={{ color: '#F1F5F9' }}>{question.text}</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {question.options.map((opt) => {
              const isCorrect = phase === 'quiz_result' && correctAns === opt;
              return (
                <div key={opt} className="rounded-2xl p-4 text-sm font-semibold"
                  style={{
                    background: isCorrect ? 'rgba(16,185,129,0.15)' : '#111827',
                    border: `1px solid ${isCorrect ? '#10B981' : '#1E293B'}`,
                    color: '#F1F5F9',
                  }}>
                  {opt}
                  {isCorrect && <span className="ml-1 text-green-400">✓</span>}
                </div>
              );
            })}
          </div>
          <SpectatorNote text="Les joueurs répondent en temps réel" />
          {phase === 'quiz_result' && <ScoreBar scores={scores} />}
        </div>
      )}

      {/* ── Calcul Flash ── */}
      {(phase === 'calcul_flash' || phase === 'calcul_flash_result') && calcul && (
        <div className="flex-1 flex flex-col gap-5 items-center justify-center">
          <div className="text-center">
            <div className="text-5xl mb-3">🧮</div>
            <p className="text-xs mb-1" style={{ color: '#64748B' }}>Calcul {calcul.number}/{calcul.total}</p>
          </div>
          <div className="w-full max-w-sm rounded-3xl p-6 text-center"
            style={{ background: '#111827', border: '1px solid #1E293B' }}>
            <p className="text-5xl font-black tracking-wide" style={{ color: '#F8FAFC' }}>{calcul.expression}</p>
            {phase === 'calcul_flash' && (
              <p className="text-sm mt-4 font-bold" style={{ color: timeLeft > 4 ? '#F59E0B' : '#EF4444' }}>⏱ {timeLeft}s</p>
            )}
          </div>
          {phase === 'calcul_flash' && <SpectatorNote text="Les joueurs calculent..." />}
          {phase === 'calcul_flash_result' && calculResult && (
            <div className="w-full max-w-sm flex flex-col gap-3">
              <div className="rounded-3xl p-4 text-center"
                style={{ background: 'rgba(14,165,233,0.08)', border: '1px solid rgba(14,165,233,0.25)' }}>
                <p className="text-sm" style={{ color: '#94A3B8' }}>Réponse</p>
                <p className="text-4xl font-black" style={{ color: '#38BDF8' }}>{calculResult.correctAnswer}</p>
              </div>
              {calculResult.answers.map((e) => (
                <div key={e.username} className="rounded-2xl px-4 py-3 flex justify-between"
                  style={{ background: e.correct ? 'rgba(16,185,129,0.1)' : '#111827', border: `1px solid ${e.correct ? '#10B981' : '#1E293B'}` }}>
                  <span style={{ color: '#F1F5F9' }}>{e.username}</span>
                  <span style={{ color: e.correct ? '#10B981' : '#94A3B8' }}>{e.answer ?? '—'} {e.correct ? '✓' : '✗'}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Chronologie ── */}
      {(phase === 'chronology' || phase === 'chronology_result') && chronology && (
        <div className="flex-1 flex flex-col gap-4">
          <div className="rounded-3xl p-5" style={{ background: '#111827', border: '1px solid #1E293B' }}>
            <p className="text-xs mb-1" style={{ color: '#64748B' }}>Chrono {chronology.number}/{chronology.total}</p>
            <p className="text-lg font-black" style={{ color: '#F1F5F9' }}>{chronology.title}</p>
            <p className="text-xs mt-1" style={{ color: '#64748B' }}>Replace du plus ancien au plus récent</p>
          </div>
          {phase === 'chronology' && (
            <div className="flex flex-col gap-2">
              {chronology.events.map((e, i) => (
                <div key={e.id} className="rounded-2xl p-3 flex items-center gap-3"
                  style={{ background: '#0A0F1E', border: '1px solid #1E293B' }}>
                  <span className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold"
                    style={{ background: '#1E293B', color: '#60A5FA' }}>{i + 1}</span>
                  <span className="text-sm" style={{ color: '#F1F5F9' }}>{e.label}</span>
                </div>
              ))}
              <SpectatorNote text="Les joueurs ordonnent les événements..." />
            </div>
          )}
          {phase === 'chronology_result' && chronoResult && (
            <div className="flex flex-col gap-3">
              <div className="rounded-3xl p-4" style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.25)' }}>
                <p className="text-xs mb-2" style={{ color: '#94A3B8' }}>Ordre correct</p>
                {chronoResult.correctOrder.map((e, i) => (
                  <div key={e.label} className="flex justify-between py-1 border-b last:border-0"
                    style={{ borderColor: '#1E293B' }}>
                    <span className="text-sm" style={{ color: '#F1F5F9' }}>{i + 1}. {e.label}</span>
                    <span className="text-xs" style={{ color: '#F59E0B' }}>{e.year}</span>
                  </div>
                ))}
              </div>
              {chronoResult.results.map((r) => (
                <div key={r.username} className="rounded-2xl px-4 py-3 flex justify-between"
                  style={{ background: r.perfect ? 'rgba(16,185,129,0.1)' : '#111827', border: `1px solid ${r.perfect ? '#10B981' : '#1E293B'}` }}>
                  <span className="font-bold" style={{ color: '#F1F5F9' }}>{r.username}</span>
                  <span style={{ color: r.perfect ? '#10B981' : '#94A3B8' }}>{r.correctPositions}/{r.total}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Prédiction ── */}
      {(phase === 'prediction' || phase === 'prediction_result') && (
        <div className="flex-1 flex flex-col gap-5 items-center justify-center">
          <div className="text-5xl">🔢</div>
          <div className="text-center">
            <p className="text-xl font-black mb-1" style={{ color: '#F1F5F9' }}>Prédiction</p>
            <p className="text-sm" style={{ color: '#94A3B8' }}>Un nombre entre 1 et 1000 est caché</p>
          </div>
          {phase === 'prediction' && (
            <>
              <p className="text-lg font-bold" style={{ color: timeLeft > 10 ? '#F1F5F9' : '#EF4444' }}>⏱ {timeLeft}s</p>
              <SpectatorNote text="Les joueurs devinent le nombre caché..." />
            </>
          )}
          {phase === 'prediction_result' && predResult && (
            <div className="w-full max-w-sm flex flex-col gap-4">
              <div className="rounded-3xl p-5 text-center"
                style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)' }}>
                <p className="text-sm" style={{ color: '#94A3B8' }}>Nombre caché</p>
                <p className="text-5xl font-black" style={{ color: '#F59E0B' }}>{predResult.secretNumber}</p>
                {predResult.closest && (
                  <p className="text-sm mt-2" style={{ color: '#10B981' }}>
                    🏆 {predResult.closest.username} le plus proche ({predResult.closest.number})
                  </p>
                )}
              </div>
              {predResult.predictions?.map((p, i) => (
                <div key={i} className="rounded-xl px-4 py-3 flex justify-between"
                  style={{ background: '#111827', border: '1px solid #1E293B' }}>
                  <span style={{ color: '#F1F5F9' }}>{p.username}</span>
                  <span style={{ color: i === 0 ? '#F59E0B' : '#64748B' }}>{p.number} <span className="text-xs">(Δ {p.distance})</span></span>
                </div>
              ))}
              <ScoreBar scores={scores} />
            </div>
          )}
        </div>
      )}

      {/* ── Devinette ── */}
      {(phase === 'devinette' || phase === 'devinette_solved') && devinette && (
        <div className="flex-1 flex flex-col gap-5">
          <div className="rounded-2xl p-6 text-center"
            style={{ background: '#111827', border: '1px solid #1E293B' }}>
            <p className="text-xs mb-2" style={{ color: '#64748B' }}>Devinette {devinette.number}/{devinette.total}</p>
            <p className="text-lg font-semibold" style={{ color: '#F1F5F9' }}>{devinette.text}</p>
            {devinette.hint && <p className="text-xs mt-2" style={{ color: '#64748B' }}>💡 {devinette.hint}</p>}
          </div>
          {phase === 'devinette' && <SpectatorNote text="Les joueurs cherchent la réponse..." />}
          {scores.length > 0 && <ScoreBar scores={scores} />}
        </div>
      )}

      {/* ── Réflexe ── */}
      {(phase === 'reflexe_ready' || phase === 'reflexe_go' || phase === 'reflexe_result') && (
        <div className="flex-1 flex flex-col items-center justify-center gap-6">
          <div className="text-5xl">{phase === 'reflexe_go' ? '⚡' : '👀'}</div>
          <p className="text-xl font-black" style={{ color: '#F1F5F9' }}>Réflexe</p>
          {phase === 'reflexe_ready' && <SpectatorNote text="Les joueurs attendent le signal..." />}
          {phase === 'reflexe_go' && (
            <>
              <div className="w-48 h-48 rounded-full flex items-center justify-center"
                style={{ background: 'rgba(239,68,68,0.15)', border: '3px solid #EF4444' }}>
                <p className="text-5xl font-black" style={{ color: '#EF4444' }}>GO !</p>
              </div>
              <SpectatorNote text="Ils tapent le plus vite possible !" />
            </>
          )}
          {phase === 'reflexe_result' && reflexResult && (
            <div className="w-full max-w-sm flex flex-col gap-4">
              <div className="rounded-3xl p-5 text-center" style={{ background: '#111827', border: '1px solid #1E293B' }}>
                <p className="text-sm" style={{ color: '#94A3B8' }}>Gagnant</p>
                <p className="text-3xl font-black" style={{ color: '#F59E0B' }}>{reflexResult.winner ?? 'Personne'}</p>
                {reflexResult.reactionTime && (
                  <p className="text-sm mt-1" style={{ color: '#64748B' }}>{reflexResult.reactionTime} ms</p>
                )}
                {reflexResult.falseStarts.length > 0 && (
                  <p className="text-xs mt-2" style={{ color: '#EF4444' }}>Faux départ : {reflexResult.falseStarts.join(', ')}</p>
                )}
              </div>
              <ScoreBar scores={scores} />
            </div>
          )}
        </div>
      )}

      {/* ── Memory Show ── */}
      {phase === 'memory_show' && (
        <div className="flex-1 flex flex-col items-center justify-center gap-6">
          <p className="text-sm" style={{ color: '#94A3B8' }}>Mémorise ! Séquence {memSubRound}/{memTotalSub}</p>
          <div className="flex flex-wrap justify-center gap-3 max-w-xs">
            {memShow.map((emoji, i) => (
              <div key={i} className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl"
                style={{ background: '#111827', border: '2px solid #1E293B' }}>
                {emoji}
              </div>
            ))}
          </div>
          <SpectatorNote text="Les joueurs mémorisent la séquence..." />
        </div>
      )}

      {/* ── Memory Input ── */}
      {phase === 'memory_input' && (
        <div className="flex-1 flex flex-col items-center justify-center gap-4">
          <div className="text-5xl">🧠</div>
          <p className="font-bold" style={{ color: '#F1F5F9' }}>Phase de saisie</p>
          <p className="text-lg font-bold" style={{ color: timeLeft > 8 ? '#F1F5F9' : '#EF4444' }}>⏱ {timeLeft}s</p>
          <SpectatorNote text="Les joueurs reproduisent la séquence..." />
          <ScoreBar scores={scores} />
        </div>
      )}

      {/* ── Memory Result ── */}
      {phase === 'memory_result' && memResult && (
        <div className="flex-1 flex flex-col gap-4">
          {memResult.sequence && (
            <div className="flex gap-2 flex-wrap justify-center">
              {memResult.sequence.map((c, i) => (
                <div key={i} className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl"
                  style={{ background: '#111827', border: '1px solid #1E293B' }}>
                  {c.emoji}
                </div>
              ))}
            </div>
          )}
          {memResult.results.map((r, i) => (
            <div key={r.username} className="rounded-2xl px-4 py-3"
              style={{ background: i === 0 ? 'rgba(16,185,129,0.1)' : '#111827', border: `1px solid ${i === 0 ? '#10B981' : '#1E293B'}` }}>
              <div className="flex justify-between">
                <span className="font-bold" style={{ color: '#F1F5F9' }}>{i === 0 ? '🥇 ' : ''}{r.username}</span>
                <span style={{ color: i === 0 ? '#10B981' : '#94A3B8' }}>{r.correct}/{r.total}</span>
              </div>
            </div>
          ))}
          <ScoreBar scores={scores} />
        </div>
      )}

      {/* ── Round End ── */}
      {phase === 'round_end' && roundEnd && (
        <div className="flex-1 flex flex-col items-center justify-center gap-4">
          <p className="text-sm" style={{ color: '#94A3B8' }}>Fin du Round {roundEnd.round}</p>
          <div className="w-full max-w-sm flex flex-col gap-3">
            {roundEnd.ranking.map((p) => (
              <div key={p.username} className="rounded-2xl px-5 py-4 flex items-center justify-between"
                style={{ background: p.rank === 1 ? 'rgba(245,158,11,0.1)' : '#111827', border: `1px solid ${p.rank === 1 ? '#F59E0B' : '#1E293B'}` }}>
                <div className="flex items-center gap-3">
                  <span className="text-xl">{p.rank === 1 ? '🥇' : p.rank === 2 ? '🥈' : p.rank === 3 ? '🥉' : `${p.rank}.`}</span>
                  <span className="font-semibold" style={{ color: '#F1F5F9' }}>{p.username}</span>
                </div>
                <span className="font-black" style={{ color: p.rank === 1 ? '#F59E0B' : '#94A3B8' }}>{p.score} pts</span>
              </div>
            ))}
          </div>
          <p className="text-xs animate-pulse" style={{ color: '#475569' }}>Prochain round dans quelques secondes...</p>
        </div>
      )}

      {/* ── Game Over ── */}
      {phase === 'game_over' && gameOver && (
        <div className="flex-1 flex flex-col items-center justify-center gap-6">
          <div className="text-center">
            <div className="text-6xl mb-3">🏆</div>
            <h2 className="text-2xl font-black mb-1" style={{ color: '#F59E0B' }}>{gameOver.winner?.username}</h2>
            <p className="text-sm" style={{ color: '#94A3B8' }}>remporte {gameOver.winner?.prize?.toLocaleString()} XAF !</p>
          </div>
          <div className="w-full max-w-sm flex flex-col gap-3">
            {gameOver.ranking.map((p) => (
              <div key={p.username} className="rounded-2xl px-5 py-4 flex items-center justify-between"
                style={{ background: p.rank === 1 ? 'rgba(245,158,11,0.12)' : '#111827', border: `1px solid ${p.rank === 1 ? '#F59E0B' : '#1E293B'}` }}>
                <div className="flex items-center gap-3">
                  <span className="text-xl">{p.rank === 1 ? '🥇' : p.rank === 2 ? '🥈' : p.rank === 3 ? '🥉' : `${p.rank}.`}</span>
                  <span className="font-semibold" style={{ color: '#F1F5F9' }}>{p.username}</span>
                </div>
                <span className="font-black" style={{ color: p.rank === 1 ? '#F59E0B' : '#94A3B8' }}>{p.score} pts</span>
              </div>
            ))}
          </div>
          <button onClick={() => { disconnectSocket(); router.push('/tournament'); }}
            className="w-full max-w-sm py-4 rounded-2xl font-bold text-white"
            style={{ background: 'linear-gradient(135deg,#3B82F6,#1D4ED8)' }}>
            Voir les tournois
          </button>
        </div>
      )}

    </main>
  );
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const ROUND_EMOJI: Record<string, string> = {
  quiz: '🎯', prediction: '🔢', calcul_flash: '🧮',
  chronology: '📚', memory: '🧠', reflexe: '⚡', devinette: '🧩',
};

const ROUND_LABEL: Record<string, string> = {
  quiz: 'Quiz', prediction: 'Prédiction', calcul_flash: 'Calcul Flash',
  chronology: 'Ordre Chronologique', memory: 'Memory Séquence',
  reflexe: 'Réflexe', devinette: 'Devinettes',
};

function ScoreBar({ scores, label = 'Classement' }: { scores: { username: string; score: number }[]; label?: string }) {
  if (scores.length === 0) return null;
  return (
    <div className="rounded-2xl p-4" style={{ background: '#0A0F1E', border: '1px solid #1E293B' }}>
      <p className="text-xs mb-2" style={{ color: '#475569' }}>{label}</p>
      <div className="flex flex-col gap-2">
        {scores.slice(0, 6).map((p, i) => (
          <div key={p.username} className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-sm">{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`}</span>
              <span className="text-sm" style={{ color: '#94A3B8' }}>{p.username}</span>
            </div>
            <span className="text-sm font-bold" style={{ color: i === 0 ? '#F59E0B' : '#64748B' }}>{p.score} pts</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function SpectatorNote({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-2 justify-center py-2 px-4 rounded-xl"
      style={{ background: 'rgba(168,85,247,0.08)', border: '1px solid rgba(168,85,247,0.2)' }}>
      <span className="text-xs" style={{ color: '#A855F7' }}>👁 {text}</span>
    </div>
  );
}

const PHASE_LABEL: Record<SpectatorAnswerReveal['phase'], string> = {
  quiz: 'Quiz',
  prediction: 'Prédiction',
  calcul_flash: 'Calcul Flash',
  chronology: 'Ordre Chronologique',
  devinette: 'Devinette',
  memory: 'Memory',
  reflexe: 'Réflexe',
};
