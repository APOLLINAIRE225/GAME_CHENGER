import { useCallback, useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, Alert, ScrollView,
  TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { useAuthStore } from '../../store/authStore';
import { useWalletStore } from '../../store/walletStore';
import { useGameSocket } from '../../hooks/useGameSocket';
import QuizGame from './games/QuizGame';
import PredictionGame from './games/PredictionGame';
import DevinetteGame from './games/DevinetteGame';
import MemoryGame, { EMOJI_TO_COLOR } from './games/MemoryGame';
import ReflexeGame from './games/ReflexeGame';
import CalculFlashGame from './games/CalculFlashGame';
import ChronologyGame from './games/ChronologyGame';
import {
  GamePhase, RoundType, RoundStartPayload,
  QuestionPayload, QuestionResultPayload,
  PredictionStartPayload, PredictionResultPayload,
  CalculFlashPayload, CalculFlashResultPayload,
  ChronologyStartPayload, ChronologyResultPayload,
  DevinettePayload, DevinetteSolvedPayload,
  MemoryShowPayload, MemoryInputPayload, MemoryResultPayload,
  ReflexReadyPayload, ReflexGoPayload, ReflexResultPayload,
  RoundEndPayload, GameOverPayload,
  PlayerAnswerProgressPayload, PlayerScore, RankingEntry,
} from '../../types';

const ROUND_LABELS: Record<RoundType, string> = {
  quiz: 'Quiz', prediction: 'Prédiction', calcul_flash: 'Calcul Flash',
  chronology: 'Ordre Chronologique', devinette: 'Devinettes',
  memory: 'Memory Séquence', reflexe: 'Réflexe',
};
const ROUND_EMOJI: Record<RoundType, string> = {
  quiz: '🎯', prediction: '🔢', calcul_flash: '🧮',
  chronology: '📚', devinette: '🧩', memory: '🧠', reflexe: '⚡',
};

export default function GameScreen({ route, navigation }: any) {
  const { tournamentId, resumed } = route.params as { tournamentId: string; resumed?: boolean };
  const user = useAuthStore((s) => s.user);
  const fetchBalance = useWalletStore((s) => s.fetchBalance);

  const [phase, setPhase] = useState<GamePhase>('waiting');
  const [roundInfo, setRoundInfo] = useState<RoundStartPayload | null>(null);
  const [toast, setToast] = useState('');
  const [answerProgress, setAnswerProgress] = useState<PlayerAnswerProgressPayload | null>(null);
  const [scores, setScores] = useState<PlayerScore[]>([]);

  // Quiz
  const [question, setQuestion] = useState<QuestionPayload | null>(null);
  const [selectedAns, setSelectedAns] = useState<string | null>(null);
  const [correctAns, setCorrectAns] = useState<string | null>(null);

  // Prédiction
  const [predData, setPredData] = useState<PredictionStartPayload | null>(null);
  const [predValue, setPredValue] = useState('');
  const [predSent, setPredSent] = useState(false);
  const [predResult, setPredResult] = useState<PredictionResultPayload | null>(null);

  // Calcul Flash
  const [calcul, setCalcul] = useState<CalculFlashPayload | null>(null);
  const [calculSent, setCalculSent] = useState(false);
  const [calculResult, setCalculResult] = useState<CalculFlashResultPayload | null>(null);

  // Chronologie
  const [chrono, setChrono] = useState<ChronologyStartPayload | null>(null);
  const [chronoSent, setChronoSent] = useState(false);
  const [chronoResult, setChronoResult] = useState<ChronologyResultPayload | null>(null);

  // Devinette
  const [devinette, setDevinette] = useState<DevinettePayload | null>(null);
  const [wrongAnswer, setWrongAnswer] = useState(false);

  // Memory
  const [memShow, setMemShow] = useState<MemoryShowPayload | null>(null);
  const [memInput, setMemInput] = useState<MemoryInputPayload | null>(null);
  const [memSelected, setMemSelected] = useState<string[]>([]);
  const [memSent, setMemSent] = useState(false);
  const [memResult, setMemResult] = useState<MemoryResultPayload | null>(null);

  // Réflexe
  const [reflexSent, setReflexSent] = useState(false);
  const [reflexResult, setReflexResult] = useState<ReflexResultPayload | null>(null);

  // Round / Game over
  const [roundEnd, setRoundEnd] = useState<RoundEndPayload | null>(null);
  const [gameOver, setGameOver] = useState<GameOverPayload | null>(null);

  // Timer
  const [timeLeft, setTimeLeft] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function startTimer(seconds: number) {
    if (timerRef.current) clearInterval(timerRef.current);
    setTimeLeft(seconds);
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) { clearInterval(timerRef.current!); return 0; }
        return prev - 1;
      });
    }, 1000);
  }

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  }

  const handleSessionReplaced = useCallback(() => {
    navigation.navigate('TournamentList');
  }, [navigation]);

  const { socket, connect, resumeTournament } = useGameSocket({ onSessionReplaced: handleSessionReplaced });

  // Connexion + reprise
  useEffect(() => {
    connect();
    if (resumed) {
      resumeTournament(tournamentId);
    }
  }, []);

  // Listeners
  useEffect(() => {
    function resetRound() {
      setAnswerProgress(null);
      setSelectedAns(null);
      setCorrectAns(null);
      setPredSent(false);
      setPredValue('');
      setPredResult(null);
      setCalculSent(false);
      setCalculResult(null);
      setChronoSent(false);
      setChronoResult(null);
      setWrongAnswer(false);
      setMemSelected([]);
      setMemSent(false);
      setMemResult(null);
      setReflexSent(false);
      setReflexResult(null);
    }

    const on = (event: string, cb: (...args: any[]) => void) => socket.on(event, cb);
    const off = (event: string, cb: (...args: any[]) => void) => socket.off(event, cb);

    const onRoundStart = (data: RoundStartPayload) => {
      resetRound();
      setRoundInfo(data);
      setPhase('round_start');
    };

    const onQuestion = (data: QuestionPayload) => {
      setQuestion(data); setSelectedAns(null); setCorrectAns(null);
      setAnswerProgress(null); setPhase('quiz'); startTimer(data.duration);
    };
    const onQuestionResult = (data: QuestionResultPayload) => {
      setCorrectAns(data.correctAnswer);
      setScores(data.scores.sort((a, b) => b.score - a.score));
      setAnswerProgress(null); setPhase('quiz_result');
    };

    const onPredictionStart = (data: PredictionStartPayload) => {
      setPredData(data); setPredSent(false); setPredValue('');
      setAnswerProgress(null); setPhase('prediction'); startTimer(data.duration);
    };
    const onPredictionResult = (data: PredictionResultPayload) => {
      setPredResult(data); setScores(data.scores.sort((a, b) => b.score - a.score));
      setAnswerProgress(null); setPhase('prediction_result');
    };

    const onCalculFlash = (data: CalculFlashPayload) => {
      setCalcul(data); setCalculSent(false);
      setAnswerProgress(null); setPhase('calcul_flash'); startTimer(data.duration);
    };
    const onCalculFlashResult = (data: CalculFlashResultPayload) => {
      setCalculResult(data);
      setScores(data.answers.map((e) => ({ userId: e.userId, username: e.username, score: e.score })).sort((a, b) => b.score - a.score));
      setAnswerProgress(null); setPhase('calcul_flash_result');
    };

    const onChronologyStart = (data: ChronologyStartPayload) => {
      setChrono(data); setChronoSent(false);
      setAnswerProgress(null); setPhase('chronology'); startTimer(data.duration);
    };
    const onChronologyResult = (data: ChronologyResultPayload) => {
      setChronoResult(data);
      setScores(data.results.map((e) => ({ userId: e.userId, username: e.username, score: e.score })).sort((a, b) => b.score - a.score));
      setAnswerProgress(null); setPhase('chronology_result');
    };

    const onDevinette = (data: DevinettePayload) => {
      setDevinette(data); setWrongAnswer(false);
      setAnswerProgress(null); setPhase('devinette'); startTimer(data.duration);
    };
    const onDevinetteSolved = (data: DevinetteSolvedPayload) => {
      setScores(data.scores.sort((a, b) => b.score - a.score));
      showToast(`🏆 ${data.winner} a trouvé ! Réponse : ${data.answer}`);
      setAnswerProgress(null); setPhase('devinette_solved');
    };
    const onDevinetteTimeout = (data: { answer: string }) => {
      showToast(`⏰ Temps écoulé ! Réponse : ${data.answer}`);
      setAnswerProgress(null); setPhase('devinette_solved');
    };
    const onWrongAnswer = () => {
      setWrongAnswer(true);
      setTimeout(() => setWrongAnswer(false), 1500);
    };

    const onMemoryShow = (data: MemoryShowPayload) => {
      setMemShow(data); setMemSelected([]); setMemSent(false); setMemResult(null);
      setPhase('memory_show');
    };
    const onMemoryInput = (data: MemoryInputPayload) => {
      setMemInput(data); setMemSelected([]); setMemSent(false);
      setAnswerProgress(null); setPhase('memory_input'); startTimer(data.duration);
    };
    const onMemoryResult = (data: MemoryResultPayload) => {
      setMemResult(data);
      setScores(data.results.map((r) => ({ userId: r.userId, username: r.username, score: r.score })));
      setAnswerProgress(null); setPhase('memory_result');
    };

    const onReflexeReady = (_data: ReflexReadyPayload) => {
      setReflexSent(false); setReflexResult(null);
      setAnswerProgress(null); setPhase('reflexe_ready');
    };
    const onReflexeGo = (data: ReflexGoPayload) => {
      setPhase('reflexe_go'); startTimer(data.duration);
    };
    const onReflexeFalseStart = () => showToast('Faux départ ! -5 points');
    const onReflexeResult = (data: ReflexResultPayload) => {
      setReflexResult(data);
      setScores(data.scores.sort((a, b) => b.score - a.score));
      setAnswerProgress(null); setPhase('reflexe_result');
    };

    const onRoundEnd = (data: RoundEndPayload) => {
      setRoundEnd(data); setPhase('round_end');
      if (timerRef.current) clearInterval(timerRef.current);
    };

    const onGameOver = (data: GameOverPayload) => {
      setGameOver(data); setPhase('game_over');
      if (timerRef.current) clearInterval(timerRef.current);
      fetchBalance();
    };

    const onProgress = (data: PlayerAnswerProgressPayload) => setAnswerProgress(data);

    const onError = (data: { message: string }) => {
      Alert.alert('Erreur', data.message, [{ text: 'OK', onPress: () => navigation.navigate('TournamentList') }]);
    };

    on('round_start', onRoundStart);
    on('question', onQuestion);
    on('question_result', onQuestionResult);
    on('prediction_start', onPredictionStart);
    on('prediction_result', onPredictionResult);
    on('calcul_flash', onCalculFlash);
    on('calcul_flash_result', onCalculFlashResult);
    on('chronology_start', onChronologyStart);
    on('chronology_result', onChronologyResult);
    on('devinette', onDevinette);
    on('devinette_solved', onDevinetteSolved);
    on('devinette_timeout', onDevinetteTimeout);
    on('wrong_answer', onWrongAnswer);
    on('memory_show', onMemoryShow);
    on('memory_input', onMemoryInput);
    on('memory_result', onMemoryResult);
    on('reflexe_ready', onReflexeReady);
    on('reflexe_go', onReflexeGo);
    on('reflexe_false_start', onReflexeFalseStart);
    on('reflexe_result', onReflexeResult);
    on('round_end', onRoundEnd);
    on('game_over', onGameOver);
    on('player_answer_progress', onProgress);
    on('error', onError);

    return () => {
      off('round_start', onRoundStart);
      off('question', onQuestion);
      off('question_result', onQuestionResult);
      off('prediction_start', onPredictionStart);
      off('prediction_result', onPredictionResult);
      off('calcul_flash', onCalculFlash);
      off('calcul_flash_result', onCalculFlashResult);
      off('chronology_start', onChronologyStart);
      off('chronology_result', onChronologyResult);
      off('devinette', onDevinette);
      off('devinette_solved', onDevinetteSolved);
      off('devinette_timeout', onDevinetteTimeout);
      off('wrong_answer', onWrongAnswer);
      off('memory_show', onMemoryShow);
      off('memory_input', onMemoryInput);
      off('memory_result', onMemoryResult);
      off('reflexe_ready', onReflexeReady);
      off('reflexe_go', onReflexeGo);
      off('reflexe_false_start', onReflexeFalseStart);
      off('reflexe_result', onReflexeResult);
      off('round_end', onRoundEnd);
      off('game_over', onGameOver);
      off('player_answer_progress', onProgress);
      off('error', onError);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [socket, navigation, fetchBalance]);

  // ── Handlers de réponse ──────────────────────────────────────────────────────

  function sendQuizAnswer(questionId: string, answer: string) {
    if (selectedAns) return;
    setSelectedAns(answer);
    socket.emit('answer_quiz', { questionId, answer });
  }

  function sendPrediction(number: number) {
    socket.emit('submit_prediction', { number });
    setPredSent(true);
  }

  function sendCalculFlash(operationId: string, answer: number) {
    if (calculSent) return;
    setCalculSent(true);
    socket.emit('answer_calcul_flash', { operationId, answer });
  }

  function sendChronology(challengeId: string, orderedIds: string[]) {
    if (chronoSent) return;
    setChronoSent(true);
    socket.emit('answer_chronology', { challengeId, orderedIds });
  }

  function sendDevinette(devinetteId: string, answer: string) {
    socket.emit('answer_devinette', { devinetteId, answer });
  }

  function sendReflexe() {
    if (reflexSent) return;
    setReflexSent(true);
    socket.emit('answer_reflexe');
  }

  function toggleMemColor(color: string) {
    if (memSent || !memInput) return;
    setMemSelected((prev) => {
      if (prev[prev.length - 1] === color) return prev.slice(0, -1);
      if (prev.length >= memInput.length) return prev;
      return [...prev, color];
    });
  }

  function clearMem() {
    setMemSelected([]);
  }

  function submitMemory() {
    if (memSent || !memInput || memSelected.length !== memInput.length) return;
    setMemSent(true);
    socket.emit('answer_memory', { sequence: memSelected });
  }

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <View style={s.screen}>
      {/* Toast */}
      {!!toast && (
        <View style={s.toast}>
          <Text style={s.toastText}>{toast}</Text>
        </View>
      )}

      {/* Progression réponses */}
      {answerProgress && (
        <View style={s.progressBar}>
          <Text style={s.progressText}>
            {answerProgress.answered}/{answerProgress.total} joueurs ont répondu
          </Text>
        </View>
      )}

      <ScrollView style={s.scroll} contentContainerStyle={s.content}>

        {/* Waiting */}
        {phase === 'waiting' && (
          <View style={s.center}>
            <ActivityIndicator size="large" color="#3B82F6" />
            <Text style={s.waitText}>Connexion au tournoi...</Text>
          </View>
        )}

        {/* Round Start */}
        {phase === 'round_start' && roundInfo && (
          <View style={s.center}>
            <Text style={s.roundLabel}>Round {roundInfo.round} / {roundInfo.totalRounds ?? 7}</Text>
            <Text style={s.roundEmoji}>{ROUND_EMOJI[roundInfo.type]}</Text>
            <Text style={s.roundTitle}>{ROUND_LABELS[roundInfo.type]}</Text>
          </View>
        )}

        {/* Quiz */}
        {(phase === 'quiz' || phase === 'quiz_result') && question && (
          <QuizGame
            data={question}
            timeLeft={timeLeft}
            selectedAns={selectedAns}
            correctAns={correctAns}
            onAnswer={sendQuizAnswer}
          />
        )}
        {phase === 'quiz_result' && scores.length > 0 && <ScoreBar scores={scores} me={user?.username} />}

        {/* Prédiction */}
        {phase === 'prediction' && predData && (
          <PredictionGame
            data={predData}
            timeLeft={timeLeft}
            sent={predSent}
            predValue={predValue}
            setPredValue={setPredValue}
            onSubmit={sendPrediction}
          />
        )}
        {phase === 'prediction_result' && predResult && (
          <View style={s.resultBox}>
            <Text style={s.resultLabel}>Nombre caché</Text>
            <Text style={s.resultBig}>{predResult.secretNumber}</Text>
            <Text style={s.resultSub}>🏆 {predResult.closest?.username} ({predResult.closest?.number})</Text>
            {predResult.predictions?.map((p, i) => (
              <View key={i} style={s.predRow}>
                <Text style={s.predName}>{p.username}</Text>
                <Text style={[s.predNum, { color: i === 0 ? '#F59E0B' : '#64748B' }]}>{p.number} (Δ {p.distance})</Text>
              </View>
            ))}
            <ScoreBar scores={scores} me={user?.username} />
          </View>
        )}

        {/* Calcul Flash */}
        {(phase === 'calcul_flash') && calcul && (
          <CalculFlashGame data={calcul} timeLeft={timeLeft} sent={calculSent} onAnswer={sendCalculFlash} />
        )}
        {phase === 'calcul_flash_result' && calculResult && calcul && (
          <View style={s.resultBox}>
            <Text style={s.resultLabel}>{calculResult.expression}</Text>
            <Text style={s.resultBig}>{calculResult.correctAnswer}</Text>
            {calculResult.answers.map((e) => (
              <View key={e.userId} style={[s.predRow, { borderColor: e.correct ? '#10B981' : '#1E293B', backgroundColor: e.correct ? 'rgba(16,185,129,0.08)' : 'transparent' }]}>
                <Text style={s.predName}>{e.username}</Text>
                <Text style={{ color: e.correct ? '#10B981' : '#94A3B8' }}>{e.answer ?? '—'}</Text>
              </View>
            ))}
            <ScoreBar scores={scores} me={user?.username} />
          </View>
        )}

        {/* Chronologie */}
        {(phase === 'chronology') && chrono && (
          <ChronologyGame data={chrono} timeLeft={timeLeft} sent={chronoSent} onAnswer={sendChronology} />
        )}
        {phase === 'chronology_result' && chronoResult && (
          <View style={s.resultBox}>
            <Text style={s.resultLabel}>Ordre correct</Text>
            {chronoResult.correctOrder.map((e, i) => (
              <View key={e.id} style={s.predRow}>
                <Text style={s.predNum}>{i + 1}.</Text>
                <Text style={s.predName}>{e.label}</Text>
                <Text style={{ color: '#F59E0B' }}>{e.year}</Text>
              </View>
            ))}
            <ScoreBar scores={scores} me={user?.username} />
          </View>
        )}

        {/* Devinette */}
        {(phase === 'devinette' || phase === 'devinette_solved') && devinette && (
          <DevinetteGame data={devinette} timeLeft={timeLeft} wrongAnswer={wrongAnswer} onAnswer={sendDevinette} />
        )}
        {phase === 'devinette_solved' && scores.length > 0 && <ScoreBar scores={scores} me={user?.username} />}

        {/* Memory */}
        {(phase === 'memory_show' || phase === 'memory_input' || phase === 'memory_result') && (
          <MemoryGame
            phase={phase}
            showData={memShow}
            inputData={memInput}
            timeLeft={timeLeft}
            selected={memSelected}
            sent={memSent}
            onToggle={toggleMemColor}
            onClear={clearMem}
            onSubmit={submitMemory}
          />
        )}
        {phase === 'memory_result' && memResult && (
          <View style={s.resultBox}>
            <Text style={s.resultLabel}>Résultat</Text>
            <View style={s.memSeq}>
              {memResult.sequence?.map((c, i) => <Text key={i} style={s.memEmoji}>{c.emoji}</Text>)}
            </View>
            {memResult.results.map((r, i) => (
              <View key={r.userId} style={[s.predRow, i === 0 ? { borderColor: '#10B981' } : {}]}>
                <Text style={s.predName}>{i === 0 ? '🥇 ' : ''}{r.username}</Text>
                <Text style={{ color: i === 0 ? '#10B981' : '#64748B' }}>{r.correct}/{r.total}</Text>
              </View>
            ))}
            <ScoreBar scores={scores} me={user?.username} />
          </View>
        )}

        {/* Réflexe */}
        {(phase === 'reflexe_ready' || phase === 'reflexe_go') && (
          <ReflexeGame phase={phase} timeLeft={timeLeft} onReflexe={sendReflexe} />
        )}
        {phase === 'reflexe_result' && reflexResult && (
          <View style={s.resultBox}>
            <Text style={s.resultLabel}>Gagnant</Text>
            <Text style={s.resultBig}>{reflexResult.winner ?? 'Personne'}</Text>
            {reflexResult.reactionTime !== null && (
              <Text style={s.resultSub}>{reflexResult.reactionTime} ms</Text>
            )}
            {reflexResult.falseStarts.length > 0 && (
              <Text style={[s.resultSub, { color: '#EF4444' }]}>Faux départ : {reflexResult.falseStarts.join(', ')}</Text>
            )}
            <ScoreBar scores={scores} me={user?.username} />
          </View>
        )}

        {/* Round End */}
        {phase === 'round_end' && roundEnd && (
          <View style={s.center}>
            <Text style={s.roundLabel}>Fin du Round {roundEnd.round}</Text>
            {roundEnd.ranking.map((p) => (
              <View key={p.username} style={[s.rankRow, p.rank === 1 ? s.rankRowFirst : {}]}>
                <Text style={s.rankIcon}>{p.rank === 1 ? '🥇' : p.rank === 2 ? '🥈' : p.rank === 3 ? '🥉' : `${p.rank}.`}</Text>
                <Text style={[s.rankName, p.username === user?.username ? { color: '#60A5FA' } : {}]}>{p.username}</Text>
                <Text style={[s.rankScore, p.rank === 1 ? { color: '#F59E0B' } : {}]}>{p.score} pts</Text>
              </View>
            ))}
            <Text style={s.waitText}>Prochain round dans quelques secondes...</Text>
          </View>
        )}

        {/* Game Over */}
        {phase === 'game_over' && gameOver && (
          <View style={s.center}>
            <Text style={s.gameOverEmoji}>🏆</Text>
            <Text style={s.gameOverWinner}>{gameOver.winner?.username}</Text>
            {gameOver.winner && (
              <Text style={s.gameOverPrize}>remporte {gameOver.winner.prize.toLocaleString()} XAF !</Text>
            )}
            {gameOver.ranking.map((p) => (
              <View key={p.username} style={[s.rankRow, p.rank === 1 ? s.rankRowFirst : {}]}>
                <Text style={s.rankIcon}>{p.rank === 1 ? '🥇' : p.rank === 2 ? '🥈' : p.rank === 3 ? '🥉' : `${p.rank}.`}</Text>
                <Text style={[s.rankName, p.username === user?.username ? { color: '#60A5FA' } : {}]}>
                  {p.username}{p.username === user?.username ? ' (toi)' : ''}
                </Text>
                <Text style={[s.rankScore, p.rank === 1 ? { color: '#F59E0B' } : {}]}>{p.score} pts</Text>
              </View>
            ))}
            <TouchableOpacity style={s.replayBtn} onPress={() => navigation.navigate('TournamentList')}>
              <Text style={s.replayBtnText}>Rejouer</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function ScoreBar({ scores, me }: { scores: PlayerScore[]; me?: string }) {
  return (
    <View style={sb.container}>
      <Text style={sb.label}>Classement</Text>
      {scores.slice(0, 5).map((p, i) => (
        <View key={p.username} style={sb.row}>
          <Text style={sb.rank}>{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`}</Text>
          <Text style={[sb.name, p.username === me ? { color: '#60A5FA' } : {}]}>{p.username}</Text>
          <Text style={[sb.score, i === 0 ? { color: '#F59E0B' } : {}]}>{p.score} pts</Text>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0A0F1E' },
  scroll: { flex: 1 },
  content: { padding: 16, paddingTop: 56, paddingBottom: 32, flexGrow: 1 },

  toast: { position: 'absolute', top: 52, left: 12, right: 12, zIndex: 99, backgroundColor: '#1a2235', borderWidth: 1, borderColor: '#1E293B', borderRadius: 14, padding: 14 },
  toastText: { color: '#F1F5F9', fontSize: 13, fontWeight: '700', textAlign: 'center' },

  progressBar: { backgroundColor: '#111827', borderBottomWidth: 1, borderBottomColor: '#1E293B', paddingHorizontal: 16, paddingVertical: 8 },
  progressText: { color: '#60A5FA', fontSize: 12, fontWeight: '600', textAlign: 'center' },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, minHeight: 400 },
  waitText: { color: '#64748B', fontSize: 14, marginTop: 8 },

  roundLabel: { color: '#94A3B8', fontSize: 13 },
  roundEmoji: { fontSize: 56 },
  roundTitle: { fontSize: 26, fontWeight: '900', color: '#F1F5F9' },

  resultBox: { gap: 12, marginTop: 8 },
  resultLabel: { color: '#94A3B8', fontSize: 12, textTransform: 'uppercase' },
  resultBig: { fontSize: 48, fontWeight: '900', color: '#F59E0B', textAlign: 'center' },
  resultSub: { color: '#10B981', fontSize: 13, textAlign: 'center' },
  predRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#111827', borderRadius: 12, borderWidth: 1, borderColor: '#1E293B', paddingHorizontal: 14, paddingVertical: 10, gap: 8 },
  predName: { color: '#F1F5F9', fontWeight: '600', flex: 1 },
  predNum: { color: '#64748B', fontSize: 13 },

  memSeq: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  memEmoji: { fontSize: 28 },

  rankRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#111827', borderRadius: 14, borderWidth: 1, borderColor: '#1E293B', paddingHorizontal: 16, paddingVertical: 12, gap: 10, width: '100%' },
  rankRowFirst: { borderColor: '#F59E0B', backgroundColor: 'rgba(245,158,11,0.08)' },
  rankIcon: { fontSize: 18, width: 30 },
  rankName: { flex: 1, color: '#F1F5F9', fontWeight: '600' },
  rankScore: { color: '#94A3B8', fontWeight: '700' },

  gameOverEmoji: { fontSize: 64 },
  gameOverWinner: { fontSize: 28, fontWeight: '900', color: '#F59E0B' },
  gameOverPrize: { fontSize: 14, color: '#94A3B8' },

  replayBtn: { backgroundColor: '#2563EB', borderRadius: 14, paddingHorizontal: 32, paddingVertical: 16, marginTop: 12 },
  replayBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});

const sb = StyleSheet.create({
  container: { backgroundColor: '#0A0F1E', borderRadius: 14, borderWidth: 1, borderColor: '#1E293B', padding: 14, marginTop: 12, gap: 8 },
  label: { color: '#475569', fontSize: 11, textTransform: 'uppercase', marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rank: { fontSize: 14, width: 28 },
  name: { flex: 1, color: '#94A3B8', fontSize: 14 },
  score: { color: '#64748B', fontSize: 13, fontWeight: '700' },
});
