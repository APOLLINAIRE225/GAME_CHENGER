'use client';
import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from '@/lib/store';
import { getSocket, disconnectSocket } from '@/lib/socket';

type Phase =
  | 'waiting'
  | 'round_start'
  | 'quiz'
  | 'quiz_result'
  | 'calcul_flash'
  | 'calcul_flash_result'
  | 'chronology'
  | 'chronology_result'
  | 'reflexe_ready'
  | 'reflexe_go'
  | 'reflexe_result'
  | 'prediction'
  | 'prediction_result'
  | 'devinette'
  | 'devinette_solved'
  | 'memory_show'
  | 'memory_input'
  | 'memory_result'
  | 'round_end'
  | 'game_over';

interface Player { username: string; score: number; rank?: number; }

interface RoundInfo {
  round: number;
  type: 'quiz' | 'prediction' | 'devinette' | 'memory' | 'reflexe' | 'calcul_flash' | 'chronology';
  totalRounds?: number;
}

interface QuestionPayload {
  id: string;
  text: string;
  options: string[];
  number: number;
  total: number;
  duration: number;
}

interface QuestionResultPayload {
  correctAnswer: string;
  scores: Player[];
}

interface PredictionStartPayload {
  duration: number;
  hint?: string;
}

interface PredictionEntry {
  username: string;
  number: number;
  distance: number;
}

interface PredictionResultPayload {
  secretNumber: number;
  closest?: PredictionEntry;
  predictions?: PredictionEntry[];
  scores: Player[];
}

interface CalculFlashPayload {
  id: string;
  expression: string;
  number: number;
  total: number;
  duration: number;
}

interface CalculFlashAnswerEntry {
  userId: string;
  username: string;
  answer: number | null;
  correct: boolean;
  score: number;
}

interface CalculFlashResultPayload {
  expression: string;
  correctAnswer: number;
  answers: CalculFlashAnswerEntry[];
}

interface ChronologyPayload {
  id: string;
  title: string;
  number: number;
  total: number;
  duration: number;
  events: {
    id: string;
    label: string;
  }[];
}

interface ChronologyResultPayload {
  title: string;
  correctOrder: {
    id: string;
    label: string;
    year: number;
  }[];
  results: {
    userId: string;
    username: string;
    answer: string[];
    correctPositions: number;
    total: number;
    perfect: boolean;
    score: number;
  }[];
}

interface DevinettePayload {
  id: string;
  text: string;
  hint?: string | null;
  number: number;
  total: number;
  duration: number;
}

interface DevinetteSolvedPayload {
  winner: string;
  answer: string;
  scores: Player[];
}

interface DevinetteTimeoutPayload {
  answer: string;
}

interface MemoryShowPayload {
  sequence: string[];
  subRound: number;
  totalSub: number;
}

interface MemoryInputPayload {
  length: number;
  duration: number;
}

interface MemoryResultEntry {
  username: string;
  score: number;
  answer?: string[];
  correct: number;
  total: number;
}

interface MemoryResultPayload {
  sequence?: { color: string; emoji: string }[];
  results: MemoryResultEntry[];
}

interface RankingPlayer {
  rank: number;
  username: string;
  score: number;
}

interface ReflexReadyPayload {
  waitHint: string;
}

interface ReflexGoPayload {
  duration: number;
}

interface ReflexResultPayload {
  winner: string | null;
  reactionTime: number | null;
  falseStarts: string[];
  scores: Player[];
}

interface RoundEndPayload {
  round: number;
  ranking: RankingPlayer[];
}

interface GameOverPayload {
  ranking: RankingPlayer[];
  winner?: {
    username: string;
    prize: number;
  };
}

interface PlayerAnswerProgressPayload {
  phase: 'quiz' | 'prediction' | 'calcul_flash' | 'chronology' | 'devinette' | 'memory' | 'reflexe';
  answered: number;
  total: number;
}

export default function GamePage() {
  const router = useRouter();
  const user   = useStore((s) => s.user);
  const setBalance = useStore((s) => s.setBalance);
  const balance    = useStore((s) => s.balance);
  const hydrated   = useStore((s) => s.hydrated);

  const [phase,        setPhase]        = useState<Phase>('waiting');
  const [roundInfo,    setRoundInfo]    = useState<RoundInfo | null>(null);
  const [question,     setQuestion]     = useState<QuestionPayload | null>(null);
  const [timeLeft,     setTimeLeft]     = useState(0);
  const [selectedAns,  setSelectedAns]  = useState<string | null>(null);
  const [correctAns,   setCorrectAns]   = useState<string | null>(null);
  const [scores,       setScores]       = useState<Player[]>([]);
  const [reflexReady,  setReflexReady]  = useState<ReflexReadyPayload | null>(null);
  const [reflexResult, setReflexResult] = useState<ReflexResultPayload | null>(null);
  const [devinette,    setDevinette]    = useState<DevinettePayload | null>(null);
  const [devinetteAns, setDevinetteAns] = useState('');
  const [devWrong,     setDevWrong]     = useState(false);
  const [prediction,   setPrediction]   = useState('');
  const [predSent,     setPredSent]     = useState(false);
  const [predResult,   setPredResult]   = useState<PredictionResultPayload | null>(null);
  const [calcul,       setCalcul]       = useState<CalculFlashPayload | null>(null);
  const [calculAnswer, setCalculAnswer] = useState('');
  const [calculSent,   setCalculSent]   = useState(false);
  const [calculResult, setCalculResult] = useState<CalculFlashResultPayload | null>(null);
  const [chronology,   setChronology]   = useState<ChronologyPayload | null>(null);
  const [chronoOrder,  setChronoOrder]  = useState<string[]>([]);
  const [chronoSent,   setChronoSent]   = useState(false);
  const [chronoResult, setChronoResult] = useState<ChronologyResultPayload | null>(null);
  const [gameOver,      setGameOver]      = useState<GameOverPayload | null>(null);
  const [roundEnd,      setRoundEnd]      = useState<RoundEndPayload | null>(null);
  const [toast,         setToast]         = useState('');
  const [answerProgress, setAnswerProgress] = useState<PlayerAnswerProgressPayload | null>(null);
  // Memory
  const [memShow,       setMemShow]       = useState<string[]>([]);
  const [memSubRound,   setMemSubRound]   = useState(1);
  const [memTotalSub,   setMemTotalSub]   = useState(3);
  const [memLength,     setMemLength]     = useState(4);
  const [memSelected,   setMemSelected]   = useState<string[]>([]);
  const [memSent,       setMemSent]       = useState(false);
  const [memResult,     setMemResult]     = useState<MemoryResultPayload | null>(null);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function startTimer(seconds: number) {
    if (timerRef.current) clearInterval(timerRef.current);
    setTimeLeft(seconds);
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) { clearInterval(timerRef.current!); return 0; }
        return prev - 1;
      });
    }, 1000);
  }

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  }

  useEffect(() => {
    if (!hydrated) return;
    if (!user) { router.push('/login'); return; }
    const socket = getSocket();
    const token = localStorage.getItem('gc_token') ?? '';
    const parts = window.location.pathname.split('/');
    const tournamentId = parts[parts.length - 1];

    function doResume() {
      socket.emit('resume_tournament', { token, tournamentId });
    }

    if (socket.connected) {
      doResume();
    } else {
      socket.once('connect', doResume);
      socket.connect();
    }

    socket.on('round_start', (data: RoundInfo) => {
      setRoundInfo(data);
      setPhase('round_start');
      setAnswerProgress(null);
      setSelectedAns(null);
      setCorrectAns(null);
      // Pour memory, on reste sur round_start jusqu'à ce que memory_show arrive
      if (data.type === 'quiz' || data.type === 'prediction' || data.type === 'devinette' || data.type === 'calcul_flash' || data.type === 'chronology') {
        const nextPhase =
          data.type === 'quiz'
            ? 'quiz'
            : data.type === 'prediction'
              ? 'prediction'
              : data.type === 'calcul_flash'
                ? 'calcul_flash'
                : data.type === 'chronology'
                  ? 'chronology'
                : 'devinette';
        setTimeout(() => setPhase(nextPhase), 2000);
      }
    });

    socket.on('reflexe_ready', (data: ReflexReadyPayload) => {
      setReflexReady(data);
      setReflexResult(null);
      setAnswerProgress(null);
      setPhase('reflexe_ready');
    });

    socket.on('reflexe_go', (data: ReflexGoPayload) => {
      setPhase('reflexe_go');
      startTimer(data.duration);
    });

    socket.on('reflexe_result', (data: ReflexResultPayload) => {
      setAnswerProgress(null);
      setReflexResult(data);
      setScores(data.scores.sort((a, b) => b.score - a.score));
      setPhase('reflexe_result');
    });

    socket.on('reflexe_false_start', () => {
      showToast('Faux départ: -5 points');
    });

    socket.on('question', (data: QuestionPayload) => {
      setQuestion(data);
      setSelectedAns(null);
      setCorrectAns(null);
      setAnswerProgress(null);
      setPhase('quiz');
      startTimer(data.duration);
    });

    socket.on('question_result', (data: QuestionResultPayload) => {
      setAnswerProgress(null);
      setCorrectAns(data.correctAnswer);
      setScores(data.scores.sort((a, b) => b.score - a.score));
      setPhase('quiz_result');
    });

    socket.on('prediction_start', (data: PredictionStartPayload) => {
      setPredSent(false);
      setPrediction('');
      setPredResult(null);
      setAnswerProgress(null);
      setPhase('prediction');
      startTimer(data.duration);
    });

    socket.on('prediction_result', (data: PredictionResultPayload) => {
      setAnswerProgress(null);
      setPredResult(data);
      setScores(data.scores.sort((a, b) => b.score - a.score));
      setPhase('prediction_result');
    });

    socket.on('calcul_flash', (data: CalculFlashPayload) => {
      setCalcul(data);
      setCalculAnswer('');
      setCalculSent(false);
      setCalculResult(null);
      setAnswerProgress(null);
      setPhase('calcul_flash');
      startTimer(data.duration);
    });

    socket.on('calcul_flash_result', (data: CalculFlashResultPayload) => {
      setAnswerProgress(null);
      setCalculResult(data);
      setScores(data.answers.map((entry) => ({ username: entry.username, score: entry.score })).sort((a, b) => b.score - a.score));
      setPhase('calcul_flash_result');
    });

    socket.on('chronology_start', (data: ChronologyPayload) => {
      setChronology(data);
      setChronoOrder(data.events.map((event) => event.id));
      setChronoSent(false);
      setChronoResult(null);
      setAnswerProgress(null);
      setPhase('chronology');
      startTimer(data.duration);
    });

    socket.on('chronology_result', (data: ChronologyResultPayload) => {
      setAnswerProgress(null);
      setChronoResult(data);
      setScores(data.results.map((entry) => ({ username: entry.username, score: entry.score })).sort((a, b) => b.score - a.score));
      setPhase('chronology_result');
    });

    socket.on('devinette', (data: DevinettePayload) => {
      setDevinette(data);
      setDevinetteAns('');
      setDevWrong(false);
      setAnswerProgress(null);
      setPhase('devinette');
      startTimer(data.duration);
    });

    socket.on('devinette_solved', (data: DevinetteSolvedPayload) => {
      setAnswerProgress(null);
      setScores(data.scores.sort((a, b) => b.score - a.score));
      showToast(`🏆 ${data.winner} a trouvé ! Réponse : ${data.answer}`);
      setPhase('devinette_solved');
    });

    socket.on('devinette_timeout', (data: DevinetteTimeoutPayload) => {
      setAnswerProgress(null);
      showToast(`⏰ Temps écoulé ! Réponse : ${data.answer}`);
      setPhase('devinette_solved');
    });

    socket.on('wrong_answer', () => {
      setDevWrong(true);
      setTimeout(() => setDevWrong(false), 1000);
    });

    socket.on('memory_show', (data: MemoryShowPayload) => {
      setMemShow(data.sequence);
      setMemSubRound(data.subRound);
      setMemTotalSub(data.totalSub);
      setMemSelected([]);
      setMemSent(false);
      setMemResult(null);
      setPhase('memory_show');
    });

    socket.on('memory_input', (data: MemoryInputPayload) => {
      setMemLength(data.length);
      setMemSelected([]);
      setMemSent(false);
      setAnswerProgress(null);
      setPhase('memory_input');
      startTimer(data.duration);
    });

    socket.on('player_answer_progress', (data: PlayerAnswerProgressPayload) => {
      setAnswerProgress(data);
    });

    socket.on('memory_result', (data: MemoryResultPayload) => {
      setAnswerProgress(null);
      setMemResult(data);
      setScores(data.results.map((r) => ({ username: r.username, score: r.score })));
      setPhase('memory_result');
    });

    socket.on('round_end', (data: RoundEndPayload) => {
      setRoundEnd(data);
      setPhase('round_end');
    });

    socket.on('game_over', (data: GameOverPayload) => {
      setGameOver(data);
      setPhase('game_over');
      if (data.winner?.username === user.username) {
        setBalance(balance + data.winner.prize);
      }
      if (timerRef.current) clearInterval(timerRef.current);
    });

    socket.on('joined', () => {
      // reprise confirmée — l'état courant arrive juste après via emitCurrentState
    });

    socket.on('error', (data: { message: string }) => {
      showToast(`Partie introuvable — ${data.message}`);
      setTimeout(() => router.push('/tournament'), 2500);
    });

    socket.on('session_replaced', () => {
      showToast('Session remplacée par une autre connexion');
      router.push('/tournament');
    });

    return () => {
      socket.off('connect', doResume);
      socket.off('joined');
      socket.off('error');
      socket.off('round_start');
      socket.off('reflexe_ready');
      socket.off('reflexe_go');
      socket.off('reflexe_result');
      socket.off('reflexe_false_start');
      socket.off('question');
      socket.off('question_result');
      socket.off('prediction_start');
      socket.off('prediction_result');
      socket.off('calcul_flash');
      socket.off('calcul_flash_result');
      socket.off('chronology_start');
      socket.off('chronology_result');
      socket.off('devinette');
      socket.off('devinette_solved');
      socket.off('devinette_timeout');
      socket.off('wrong_answer');
      socket.off('memory_show');
      socket.off('memory_input');
      socket.off('memory_result');
      socket.off('player_answer_progress');
      socket.off('round_end');
      socket.off('game_over');
      socket.off('session_replaced');
    };
  }, [hydrated, user, router, balance, setBalance]);

  function sendQuizAnswer(answer: string) {
    if (selectedAns || !question) return;
    setSelectedAns(answer);
    getSocket().emit('answer_quiz', { questionId: question.id, answer });
  }

  function sendPrediction() {
    const num = parseInt(prediction);
    if (isNaN(num) || num < 1 || num > 1000) return;
    getSocket().emit('submit_prediction', { number: num });
    setPredSent(true);
  }

  function sendCalculFlash() {
    if (!calcul || calculSent || calculAnswer.trim() === '') return;
    const submitted = Number(calculAnswer);
    if (Number.isNaN(submitted)) return;
    getSocket().emit('answer_calcul_flash', { operationId: calcul.id, answer: submitted });
    setCalculSent(true);
  }

  function moveChronoItem(index: number, direction: -1 | 1) {
    setChronoOrder((prev) => {
      const nextIndex = index + direction;
      if (nextIndex < 0 || nextIndex >= prev.length) return prev;
      const copy = [...prev];
      [copy[index], copy[nextIndex]] = [copy[nextIndex], copy[index]];
      return copy;
    });
  }

  function sendChronology() {
    if (!chronology || chronoSent || chronoOrder.length !== chronology.events.length) return;
    getSocket().emit('answer_chronology', { challengeId: chronology.id, orderedIds: chronoOrder });
    setChronoSent(true);
  }

  const COLOR_MAP: Record<string, { bg: string; label: string }> = {
    rouge:  { bg: '#EF4444', label: '🔴' },
    bleu:   { bg: '#3B82F6', label: '🔵' },
    vert:   { bg: '#10B981', label: '🟢' },
    jaune:  { bg: '#F59E0B', label: '🟡' },
    violet: { bg: '#8B5CF6', label: '🟣' },
    orange: { bg: '#F97316', label: '🟠' },
  };

  function toggleMemColor(color: string) {
    if (memSent) return;
    setMemSelected(prev => {
      if (prev[prev.length - 1] === color) return prev.slice(0, -1); // undo dernier
      if (prev.length >= memLength) return prev;                      // séquence pleine
      return [...prev, color];
    });
  }

  function submitMemory() {
    if (memSent || memSelected.length !== memLength) return;
    getSocket().emit('answer_memory', { sequence: memSelected });
    setMemSent(true);
  }

  function sendDevinette() {
    if (!devinette || !devinetteAns.trim()) return;
    getSocket().emit('answer_devinette', { devinetteId: devinette.id, answer: devinetteAns.trim() });
  }

  function sendReflex() {
    getSocket().emit('answer_reflexe');
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <main className="flex flex-col min-h-screen px-4 pt-16 pb-8 relative">
      {toast && (
        <div className="fixed top-16 left-4 right-4 z-50 py-3 px-4 rounded-2xl text-sm font-bold text-center"
          style={{ background: '#1a2235', border: '1px solid #1E293B', color: '#F1F5F9' }}>
          {toast}
        </div>
      )}

      {answerProgress && ANSWER_PROGRESS_PHASES.has(phase) && answerProgress.phase === phase && (
        <div className="mb-4 rounded-2xl px-4 py-3" style={{ background: '#111827', border: '1px solid #1E293B' }}>
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-semibold" style={{ color: '#F1F5F9' }}>
              Réponses en direct
            </p>
            <span className="text-xs font-bold" style={{ color: '#60A5FA' }}>
              {answerProgress.answered}/{answerProgress.total} joueurs
            </span>
          </div>
          <p className="text-[11px] mt-1" style={{ color: '#64748B' }}>
            Le nombre monte à chaque validation, sans afficher les réponses.
          </p>
        </div>
      )}

      {/* ── Waiting ── */}
      {phase === 'waiting' && (
        <div className="flex-1 flex items-center justify-center flex-col gap-4">
          <div className="text-6xl animate-bounce">🎮</div>
          <p className="font-bold text-lg" style={{ color: '#F1F5F9' }}>Chargement du jeu...</p>
        </div>
      )}

      {/* ── Round Start ── */}
      {phase === 'round_start' && roundInfo && (
        <div className="flex-1 flex items-center justify-center flex-col gap-3">
          <p className="text-sm" style={{ color: '#94A3B8' }}>Round {roundInfo.round} / {roundInfo.totalRounds ?? 7}</p>
          <div className="text-6xl">
            {roundInfo.type === 'quiz' ? '🎯' : roundInfo.type === 'prediction' ? '🔢' : roundInfo.type === 'calcul_flash' ? '🧮' : roundInfo.type === 'chronology' ? '📚' : roundInfo.type === 'memory' ? '🧠' : roundInfo.type === 'reflexe' ? '⚡' : '🧩'}
          </div>
          <h2 className="text-2xl font-black" style={{ color: '#F1F5F9' }}>
            {roundInfo.type === 'quiz' ? 'Quiz' : roundInfo.type === 'prediction' ? 'Prédiction' : roundInfo.type === 'calcul_flash' ? 'Calcul Flash' : roundInfo.type === 'chronology' ? 'Ordre Chronologique' : roundInfo.type === 'memory' ? 'Memory Séquence' : roundInfo.type === 'reflexe' ? 'Réflexe' : 'Devinettes'}
          </h2>
        </div>
      )}

      {/* ── Réflexe ── */}
      {(phase === 'reflexe_ready' || phase === 'reflexe_go' || phase === 'reflexe_result') && (
        <div className="flex-1 flex flex-col items-center justify-center gap-6">
          <div className="text-center">
            <div className="text-5xl mb-2">{phase === 'reflexe_go' ? '⚡' : '👀'}</div>
            <p className="text-xl font-black" style={{ color: '#F1F5F9' }}>Réflexe</p>
            <p className="text-sm" style={{ color: '#94A3B8' }}>
              {phase === 'reflexe_ready' ? (reflexReady?.waitHint ?? 'Attends le signal') : phase === 'reflexe_go' ? 'Touche dès que le signal apparaît' : 'Résultat du round'}
            </p>
          </div>

          {(phase === 'reflexe_ready' || phase === 'reflexe_go') && (
            <>
              {phase === 'reflexe_go' && (
                <p className="text-lg font-bold" style={{ color: timeLeft > 3 ? '#F1F5F9' : '#EF4444' }}>
                  ⏱ {timeLeft}s
                </p>
              )}
              <button
                onClick={sendReflex}
                className="w-full max-w-sm py-10 rounded-3xl font-black text-3xl text-white transition-transform active:scale-95"
                style={{
                  background: phase === 'reflexe_go' ? 'linear-gradient(135deg, #EF4444, #F59E0B)' : '#1E293B',
                  boxShadow: phase === 'reflexe_go' ? '0 0 30px rgba(239,68,68,0.35)' : 'none',
                }}
              >
                {phase === 'reflexe_go' ? 'TAPE !' : 'ATTENDS'}
              </button>
            </>
          )}

          {phase === 'reflexe_result' && reflexResult && (
            <div className="w-full max-w-sm flex flex-col gap-4">
              <div className="rounded-3xl p-5 text-center" style={{ background: '#111827', border: '1px solid #1E293B' }}>
                <p className="text-sm" style={{ color: '#94A3B8' }}>Gagnant</p>
                <p className="text-3xl font-black" style={{ color: '#F59E0B' }}>
                  {reflexResult.winner ?? 'Personne'}
                </p>
                <p className="text-sm mt-2" style={{ color: '#64748B' }}>
                  {reflexResult.reactionTime !== null ? `${reflexResult.reactionTime} ms` : 'Aucune réaction valide'}
                </p>
                {reflexResult.falseStarts.length > 0 && (
                  <p className="text-xs mt-2" style={{ color: '#EF4444' }}>
                    Faux départ: {reflexResult.falseStarts.join(', ')}
                  </p>
                )}
              </div>
              <ScoreBar scores={scores} currentUser={user?.username} />
            </div>
          )}
        </div>
      )}

      {/* ── Quiz ── */}
      {(phase === 'quiz' || phase === 'quiz_result') && question && (
        <div className="flex-1 flex flex-col gap-4">
          {/* Progress + Timer */}
          <div className="flex items-center justify-between">
            <span className="text-xs" style={{ color: '#64748B' }}>
              Question {question.number}/{question.total}
            </span>
            <div className="flex items-center gap-2">
              <div className="w-24 h-2 rounded-full overflow-hidden" style={{ background: '#1E293B' }}>
                <div className="h-full rounded-full transition-all"
                  style={{ width: `${(timeLeft / question.duration) * 100}%`,
                    background: timeLeft > 5 ? '#3B82F6' : '#EF4444' }} />
              </div>
              <span className="text-sm font-bold" style={{ color: timeLeft > 5 ? '#F1F5F9' : '#EF4444' }}>
                {timeLeft}s
              </span>
            </div>
          </div>

          {/* Question */}
          <div className="rounded-2xl p-5" style={{ background: '#111827', border: '1px solid #1E293B' }}>
            <p className="text-base font-semibold" style={{ color: '#F1F5F9' }}>{question.text}</p>
          </div>

          {/* Options */}
          <div className="grid grid-cols-2 gap-3">
            {question.options.map((opt: string) => {
              const isSelected = selectedAns === opt;
              const isCorrect  = correctAns === opt;
              const isWrong    = phase === 'quiz_result' && isSelected && !isCorrect;
              return (
                <button key={opt} onClick={() => sendQuizAnswer(opt)}
                  disabled={!!selectedAns}
                  className="rounded-2xl p-4 text-sm font-semibold text-left transition-all"
                  style={{
                    background: isCorrect ? 'rgba(16,185,129,0.15)' : isWrong ? 'rgba(239,68,68,0.15)' : isSelected ? 'rgba(59,130,246,0.15)' : '#111827',
                    border: `1px solid ${isCorrect ? '#10B981' : isWrong ? '#EF4444' : isSelected ? '#3B82F6' : '#1E293B'}`,
                    color: '#F1F5F9',
                  }}>
                  {opt}
                </button>
              );
            })}
          </div>

          {/* Scores après réponse */}
          {phase === 'quiz_result' && (
            <ScoreBar scores={scores} currentUser={user?.username} />
          )}
        </div>
      )}

      {/* ── Prédiction ── */}
      {phase === 'prediction' && (
        <div className="flex-1 flex flex-col gap-6 items-center justify-center">
          <div className="text-5xl">🔢</div>
          <div className="text-center">
            <p className="text-xl font-black mb-1" style={{ color: '#F1F5F9' }}>Prédiction</p>
            <p className="text-sm" style={{ color: '#94A3B8' }}>Un nombre entre 1 et 1000 est caché. Qui sera le plus proche ?</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="text-lg font-bold" style={{ color: timeLeft > 10 ? '#F1F5F9' : '#EF4444' }}>
              ⏱ {timeLeft}s
            </div>
          </div>
          {!predSent ? (
            <div className="w-full max-w-xs flex flex-col gap-3">
              <input type="number" min={1} max={1000} placeholder="Ton nombre (1-1000)"
                value={prediction} onChange={(e) => setPrediction(e.target.value)}
                className="w-full px-4 py-4 rounded-2xl text-center text-2xl font-black outline-none"
                style={{ background: '#111827', border: '1px solid #1E293B', color: '#F59E0B' }} />
              <button onClick={sendPrediction}
                className="py-4 rounded-2xl font-bold text-white"
                style={{ background: 'linear-gradient(135deg, #3B82F6, #1D4ED8)' }}>
                Valider
              </button>
            </div>
          ) : (
            <div className="text-center">
              <div className="text-5xl mb-2">✅</div>
              <p className="font-bold" style={{ color: '#10B981' }}>Réponse envoyée — {prediction}</p>
              <p className="text-sm mt-1" style={{ color: '#64748B' }}>En attente des autres joueurs...</p>
            </div>
          )}
        </div>
      )}

      {/* ── Résultat Prédiction ── */}
      {phase === 'prediction_result' && predResult && (
        <div className="flex-1 flex flex-col gap-4">
          <div className="rounded-3xl p-5 text-center"
            style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)' }}>
            <p className="text-sm" style={{ color: '#94A3B8' }}>Nombre caché</p>
            <p className="text-5xl font-black" style={{ color: '#F59E0B' }}>{predResult.secretNumber}</p>
            <p className="text-sm mt-2" style={{ color: '#10B981' }}>
              🏆 {predResult.closest?.username} le plus proche ({predResult.closest?.number})
            </p>
          </div>
          <div className="flex flex-col gap-2">
            {predResult.predictions?.map((p, i: number) => (
              <div key={i} className="rounded-xl px-4 py-3 flex justify-between"
                style={{ background: '#111827', border: '1px solid #1E293B' }}>
                <span style={{ color: '#F1F5F9' }}>{p.username}</span>
                <span style={{ color: i === 0 ? '#F59E0B' : '#64748B' }}>
                  {p.number} <span className="text-xs">(Δ {p.distance})</span>
                </span>
              </div>
            ))}
          </div>
          <ScoreBar scores={scores} currentUser={user?.username} />
        </div>
      )}

      {/* ── Calcul Flash ── */}
      {(phase === 'calcul_flash' || phase === 'calcul_flash_result') && calcul && (
        <div className="flex-1 flex flex-col gap-5 items-center justify-center">
          <div className="text-center">
            <p className="text-xs mb-1" style={{ color: '#64748B' }}>
              Calcul {calcul.number}/{calcul.total}
            </p>
            <div className="text-5xl mb-3">🧮</div>
            <p className="text-sm" style={{ color: '#94A3B8' }}>Réponds juste, réponds vite.</p>
          </div>

          <div className="w-full max-w-sm rounded-3xl p-6 text-center"
            style={{ background: '#111827', border: '1px solid #1E293B' }}>
            <p className="text-sm mb-2" style={{ color: '#64748B' }}>Opération</p>
            <p className="text-5xl font-black tracking-wide" style={{ color: '#F8FAFC' }}>
              {calcul.expression}
            </p>
            {phase === 'calcul_flash' && (
              <p className="text-sm mt-4 font-bold" style={{ color: timeLeft > 4 ? '#F59E0B' : '#EF4444' }}>
                ⏱ {timeLeft}s
              </p>
            )}
          </div>

          {phase === 'calcul_flash' && (
            !calculSent ? (
              <div className="w-full max-w-sm flex flex-col gap-3">
                <input
                  type="number"
                  inputMode="numeric"
                  placeholder="Résultat"
                  value={calculAnswer}
                  onChange={(e) => setCalculAnswer(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && sendCalculFlash()}
                  className="w-full px-4 py-4 rounded-2xl text-center text-3xl font-black outline-none"
                  style={{ background: '#0A0F1E', border: '1px solid #1E293B', color: '#38BDF8' }}
                />
                <button
                  onClick={sendCalculFlash}
                  className="py-4 rounded-2xl font-bold text-white"
                  style={{ background: 'linear-gradient(135deg, #0EA5E9, #2563EB)' }}
                >
                  Valider
                </button>
              </div>
            ) : (
              <div className="text-center">
                <div className="text-5xl mb-2">✅</div>
                <p className="font-bold" style={{ color: '#10B981' }}>Réponse envoyée</p>
                <p className="text-sm mt-1" style={{ color: '#64748B' }}>Attente de la fin du chrono...</p>
              </div>
            )
          )}

          {phase === 'calcul_flash_result' && calculResult && (
            <div className="w-full max-w-sm flex flex-col gap-4">
              <div className="rounded-3xl p-5 text-center"
                style={{ background: 'rgba(14,165,233,0.08)', border: '1px solid rgba(14,165,233,0.25)' }}>
                <p className="text-sm" style={{ color: '#94A3B8' }}>{calculResult.expression}</p>
                <p className="text-4xl font-black" style={{ color: '#38BDF8' }}>
                  {calculResult.correctAnswer}
                </p>
              </div>
              <div className="flex flex-col gap-2">
                {calculResult.answers.map((entry) => (
                  <div
                    key={entry.userId}
                    className="rounded-2xl px-4 py-3 flex items-center justify-between"
                    style={{
                      background: entry.correct ? 'rgba(16,185,129,0.1)' : '#111827',
                      border: `1px solid ${entry.correct ? '#10B981' : '#1E293B'}`,
                    }}
                  >
                    <span style={{ color: '#F1F5F9' }}>{entry.username}</span>
                    <span style={{ color: entry.correct ? '#10B981' : '#94A3B8' }}>
                      {entry.answer ?? 'Aucune réponse'}
                    </span>
                  </div>
                ))}
              </div>
              <ScoreBar scores={scores} currentUser={user?.username} />
            </div>
          )}
        </div>
      )}

      {/* ── Ordre Chronologique ── */}
      {(phase === 'chronology' || phase === 'chronology_result') && chronology && (
        <div className="flex-1 flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <span className="text-xs" style={{ color: '#64748B' }}>
              Chrono {chronology.number}/{chronology.total}
            </span>
            {phase === 'chronology' && (
              <span className="text-sm font-bold" style={{ color: timeLeft > 8 ? '#F1F5F9' : '#EF4444' }}>
                ⏱ {timeLeft}s
              </span>
            )}
          </div>

          <div className="rounded-3xl p-5" style={{ background: '#111827', border: '1px solid #1E293B' }}>
            <p className="text-sm mb-2" style={{ color: '#94A3B8' }}>Replace du plus ancien au plus récent</p>
            <p className="text-lg font-black" style={{ color: '#F1F5F9' }}>{chronology.title}</p>
          </div>

          {phase === 'chronology' && (
            <>
              <div className="flex flex-col gap-3">
                {chronoOrder.map((eventId, index) => {
                  const event = chronology.events.find((item) => item.id === eventId);
                  if (!event) return null;
                  return (
                    <div key={event.id} className="rounded-2xl p-4 flex items-center gap-3"
                      style={{ background: '#111827', border: '1px solid #1E293B' }}>
                      <div className="w-9 h-9 rounded-xl flex items-center justify-center font-black"
                        style={{ background: '#0A0F1E', color: '#60A5FA' }}>
                        {index + 1}
                      </div>
                      <div className="flex-1">
                        <p className="font-semibold" style={{ color: '#F1F5F9' }}>{event.label}</p>
                      </div>
                      <div className="flex flex-col gap-2">
                        <button onClick={() => moveChronoItem(index, -1)} disabled={chronoSent || index === 0}
                          className="w-10 h-10 rounded-xl font-black"
                          style={{ background: '#1E293B', color: '#F8FAFC', opacity: chronoSent || index === 0 ? 0.4 : 1 }}>
                          ↑
                        </button>
                        <button onClick={() => moveChronoItem(index, 1)} disabled={chronoSent || index === chronoOrder.length - 1}
                          className="w-10 h-10 rounded-xl font-black"
                          style={{ background: '#1E293B', color: '#F8FAFC', opacity: chronoSent || index === chronoOrder.length - 1 ? 0.4 : 1 }}>
                          ↓
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button onClick={sendChronology} disabled={chronoSent}
                className="w-full py-4 rounded-2xl font-bold text-white"
                style={{ background: chronoSent ? '#1E293B' : 'linear-gradient(135deg, #F59E0B, #EA580C)' }}>
                {chronoSent ? '✅ Ordre envoyé' : 'Valider l’ordre'}
              </button>
            </>
          )}

          {phase === 'chronology_result' && chronoResult && (
            <div className="flex flex-col gap-4">
              <div className="rounded-3xl p-5" style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.25)' }}>
                <p className="text-sm mb-3" style={{ color: '#94A3B8' }}>Ordre correct</p>
                <div className="flex flex-col gap-2">
                  {chronoResult.correctOrder.map((event, index) => (
                    <div key={event.id} className="flex items-center justify-between rounded-2xl px-4 py-3"
                      style={{ background: '#111827', border: '1px solid #1E293B' }}>
                      <span style={{ color: '#F1F5F9' }}>{index + 1}. {event.label}</span>
                      <span style={{ color: '#F59E0B' }}>{event.year}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                {chronoResult.results.map((entry) => (
                  <div key={entry.userId} className="rounded-2xl p-4"
                    style={{ background: entry.perfect ? 'rgba(16,185,129,0.1)' : '#111827', border: `1px solid ${entry.perfect ? '#10B981' : '#1E293B'}` }}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-bold" style={{ color: '#F1F5F9' }}>{entry.username}</span>
                      <span style={{ color: entry.perfect ? '#10B981' : '#94A3B8' }}>
                        {entry.correctPositions}/{entry.total}
                      </span>
                    </div>
                    <p className="text-xs" style={{ color: '#64748B' }}>
                      {entry.answer.length > 0 ? entry.answer.join(' → ') : 'Aucune réponse'}
                    </p>
                  </div>
                ))}
              </div>
              <ScoreBar scores={scores} currentUser={user?.username} />
            </div>
          )}
        </div>
      )}

      {/* ── Devinette ── */}
      {(phase === 'devinette' || phase === 'devinette_solved') && devinette && (
        <div className="flex-1 flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <span className="text-xs" style={{ color: '#64748B' }}>
              Devinette {devinette.number}/{devinette.total}
            </span>
            <span className="text-sm font-bold" style={{ color: timeLeft > 10 ? '#F1F5F9' : '#EF4444' }}>
              ⏱ {timeLeft}s
            </span>
          </div>

          <div className="rounded-2xl p-6 text-center"
            style={{ background: '#111827', border: '1px solid #1E293B' }}>
            <p className="text-lg font-semibold" style={{ color: '#F1F5F9' }}>{devinette.text}</p>
            {devinette.hint && (
              <p className="text-xs mt-2" style={{ color: '#64748B' }}>💡 {devinette.hint}</p>
            )}
          </div>

          {phase === 'devinette' && (
            <div className="flex gap-2">
              <input type="text" placeholder="Ta réponse..."
                value={devinetteAns}
                onChange={(e) => setDevinetteAns(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendDevinette()}
                className="flex-1 px-4 py-3 rounded-2xl text-sm outline-none"
                style={{
                  background: devWrong ? 'rgba(239,68,68,0.1)' : '#111827',
                  border: `1px solid ${devWrong ? '#EF4444' : '#1E293B'}`,
                  color: '#F1F5F9',
                }} />
              <button onClick={sendDevinette}
                className="px-5 rounded-2xl font-bold text-white"
                style={{ background: 'linear-gradient(135deg, #3B82F6, #1D4ED8)' }}>
                ➤
              </button>
            </div>
          )}

          {scores.length > 0 && <ScoreBar scores={scores} currentUser={user?.username} />}
        </div>
      )}

      {/* ── Memory Show ── */}
      {phase === 'memory_show' && (
        <div className="flex-1 flex flex-col items-center justify-center gap-6">
          <div className="text-center">
            <p className="text-sm mb-1" style={{ color: '#94A3B8' }}>
              Mémorise ! Séquence {memSubRound}/{memTotalSub}
            </p>
            <p className="font-bold text-lg" style={{ color: '#F1F5F9' }}>
              {memShow.length} couleurs — retiens l&apos;ordre !
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3 max-w-xs">
            {memShow.map((emoji, i) => (
              <div key={i} className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl"
                style={{ background: '#111827', border: '2px solid #1E293B',
                  animation: `fadeIn 0.2s ease ${i * 0.15}s both` }}>
                {emoji}
              </div>
            ))}
          </div>
          <p className="text-sm animate-pulse" style={{ color: '#64748B' }}>Mémorise maintenant...</p>
        </div>
      )}

      {/* ── Memory Input ── */}
      {phase === 'memory_input' && (
        <div className="flex-1 flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <p className="font-bold" style={{ color: '#F1F5F9' }}>
              Reproduis la séquence ({memSelected.length}/{memLength})
            </p>
            <span className="text-sm font-bold" style={{ color: timeLeft > 8 ? '#F1F5F9' : '#EF4444' }}>
              ⏱ {timeLeft}s
            </span>
          </div>

          {/* Séquence en cours de construction */}
          <div className="flex flex-wrap gap-2 min-h-16 p-3 rounded-2xl"
            style={{ background: '#0A0F1E', border: '1px solid #1E293B' }}>
            {memSelected.map((c, i) => (
              <div key={i} className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl"
                style={{ background: COLOR_MAP[c]?.bg + '30', border: `2px solid ${COLOR_MAP[c]?.bg}` }}>
                {COLOR_MAP[c]?.label}
              </div>
            ))}
            {memSelected.length < memLength && (
              <div className="w-12 h-12 rounded-xl border-2 border-dashed flex items-center justify-center"
                style={{ borderColor: '#1E293B' }}>
                <span style={{ color: '#475569', fontSize: 10 }}>{memLength - memSelected.length}</span>
              </div>
            )}
          </div>

          {/* Palette de couleurs */}
          <div className="grid grid-cols-3 gap-3">
            {Object.entries(COLOR_MAP).map(([color, { bg, label }]) => (
              <button key={color} onClick={() => toggleMemColor(color)} disabled={memSent}
                className="h-16 rounded-2xl text-3xl transition-transform active:scale-95"
                style={{ background: bg + '25', border: `2px solid ${bg}60` }}>
                {label}
              </button>
            ))}
          </div>

          <div className="flex gap-3">
            <button onClick={() => setMemSelected([])} disabled={memSent || memSelected.length === 0}
              className="flex-1 py-3 rounded-2xl font-bold text-sm"
              style={{ background: '#1E293B', color: '#94A3B8' }}>
              Effacer
            </button>
            <button onClick={submitMemory} disabled={memSent || memSelected.length !== memLength}
              className="flex-1 py-3 rounded-2xl font-bold text-white text-sm"
              style={{ background: memSelected.length === memLength
                ? 'linear-gradient(135deg, #10B981, #059669)' : '#1E293B',
                opacity: memSent ? 0.5 : 1 }}>
              {memSent ? '✅ Envoyé' : 'Valider'}
            </button>
          </div>
        </div>
      )}

      {/* ── Memory Result ── */}
      {phase === 'memory_result' && memResult && (
        <div className="flex-1 flex flex-col gap-4">
          <p className="font-bold" style={{ color: '#F1F5F9' }}>Résultat</p>
          <div className="flex gap-2 flex-wrap">
            {memResult.sequence?.map((c, i: number) => (
              <div key={i} className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl"
                style={{ background: '#111827', border: '1px solid #1E293B' }}>
                {c.emoji}
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            {memResult.results?.map((r, i: number) => (
              <div key={r.username} className="rounded-2xl px-4 py-3"
                style={{ background: i === 0 ? 'rgba(16,185,129,0.1)' : '#111827',
                  border: `1px solid ${i === 0 ? '#10B981' : '#1E293B'}` }}>
                <div className="flex justify-between mb-1">
                  <span className="font-bold text-sm" style={{ color: '#F1F5F9' }}>
                    {i === 0 ? '🥇 ' : ''}{r.username}
                  </span>
                  <span className="text-sm font-bold" style={{ color: i === 0 ? '#10B981' : '#94A3B8' }}>
                    {r.correct}/{r.total} correctes
                  </span>
                </div>
                <div className="flex gap-1 flex-wrap">
                  {r.answer?.map((e: string, j: number) => (
                    <span key={j} className="text-lg">{e}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <ScoreBar scores={scores} currentUser={user?.username} />
        </div>
      )}

      {/* ── Round End ── */}
      {phase === 'round_end' && roundEnd && (
        <div className="flex-1 flex flex-col items-center justify-center gap-4">
          <p className="text-sm" style={{ color: '#94A3B8' }}>Fin du Round {roundEnd.round}</p>
          <div className="w-full max-w-sm flex flex-col gap-3">
            {roundEnd.ranking.map((p) => (
              <div key={p.username} className="rounded-2xl px-5 py-4 flex items-center justify-between"
                style={{ background: p.rank === 1 ? 'rgba(245,158,11,0.1)' : '#111827',
                  border: `1px solid ${p.rank === 1 ? '#F59E0B' : '#1E293B'}` }}>
                <div className="flex items-center gap-3">
                  <span className="text-xl">{p.rank === 1 ? '🥇' : p.rank === 2 ? '🥈' : p.rank === 3 ? '🥉' : `${p.rank}.`}</span>
                  <span className="font-semibold" style={{ color: '#F1F5F9' }}>{p.username}</span>
                </div>
                <span className="font-black" style={{ color: p.rank === 1 ? '#F59E0B' : '#94A3B8' }}>
                  {p.score} pts
                </span>
              </div>
            ))}
          </div>
          <p className="text-xs" style={{ color: '#475569' }}>Prochain round dans quelques secondes...</p>
        </div>
      )}

      {/* ── Game Over ── */}
      {phase === 'game_over' && gameOver && (
        <div className="flex-1 flex flex-col items-center justify-center gap-6">
          <div className="text-center">
            <div className="text-6xl mb-3">🏆</div>
            <h2 className="text-2xl font-black mb-1" style={{ color: '#F59E0B' }}>
              {gameOver.winner?.username}
            </h2>
            <p className="text-sm" style={{ color: '#94A3B8' }}>
              remporte {gameOver.winner?.prize?.toLocaleString()} XAF !
            </p>
          </div>

          <div className="w-full max-w-sm flex flex-col gap-3">
            {gameOver.ranking.map((p) => (
              <div key={p.username} className="rounded-2xl px-5 py-4 flex items-center justify-between"
                style={{ background: p.rank === 1 ? 'rgba(245,158,11,0.12)' : '#111827',
                  border: `1px solid ${p.rank === 1 ? '#F59E0B' : '#1E293B'}` }}>
                <div className="flex items-center gap-3">
                  <span className="text-xl">{p.rank === 1 ? '🥇' : p.rank === 2 ? '🥈' : p.rank === 3 ? '🥉' : `${p.rank}.`}</span>
                  <span className="font-semibold" style={{ color: p.username === user?.username ? '#60A5FA' : '#F1F5F9' }}>
                    {p.username} {p.username === user?.username ? '(toi)' : ''}
                  </span>
                </div>
                <span className="font-black" style={{ color: p.rank === 1 ? '#F59E0B' : '#94A3B8' }}>
                  {p.score} pts
                </span>
              </div>
            ))}
          </div>

          <button onClick={() => { disconnectSocket(); router.push('/tournament'); }}
            className="w-full max-w-sm py-4 rounded-2xl font-bold text-white"
            style={{ background: 'linear-gradient(135deg, #3B82F6, #1D4ED8)' }}>
            Rejouer
          </button>
        </div>
      )}
    </main>
  );
}

function ScoreBar({ scores, currentUser }: { scores: Player[]; currentUser?: string }) {
  return (
    <div className="rounded-2xl p-4" style={{ background: '#0A0F1E', border: '1px solid #1E293B' }}>
      <p className="text-xs mb-2" style={{ color: '#475569' }}>Classement</p>
      <div className="flex flex-col gap-2">
        {scores.slice(0, 5).map((p, i) => (
          <div key={p.username} className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-sm">{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`}</span>
              <span className="text-sm" style={{ color: p.username === currentUser ? '#60A5FA' : '#94A3B8' }}>
                {p.username}
              </span>
            </div>
            <span className="text-sm font-bold" style={{ color: i === 0 ? '#F59E0B' : '#64748B' }}>
              {p.score} pts
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

const ANSWER_PROGRESS_PHASES = new Set<Phase>([
  'quiz',
  'prediction',
  'calcul_flash',
  'chronology',
  'devinette',
  'memory_input',
  'reflexe_go',
]);
