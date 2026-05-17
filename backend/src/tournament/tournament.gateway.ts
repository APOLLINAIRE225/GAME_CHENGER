import {
  WebSocketGateway, WebSocketServer, SubscribeMessage,
  MessageBody, ConnectedSocket, OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { TournamentService, LEVEL_CONFIG } from './tournament.service';
import {
  QUIZ_QUESTIONS,
  DEVINETTES,
  CHRONOLOGY_CHALLENGES,
  Question,
  Devinette,
  ChronologyChallenge,
} from '../questions/questions.data';

// ── Types internes ────────────────────────────────────────────────────────────

type RoundType = 'quiz' | 'prediction' | 'devinette' | 'memory' | 'reflexe' | 'calcul_flash' | 'chronology';

const COLORS = ['rouge', 'bleu', 'vert', 'jaune', 'violet', 'orange'];
const COLOR_EMOJI: Record<string, string> = {
  rouge: '🔴', bleu: '🔵', vert: '🟢', jaune: '🟡', violet: '🟣', orange: '🟠',
};

interface PlayerState {
  userId: string;
  username: string;
  socketId: string;
  score: number;
}

interface CalculFlashOperation {
  id: string;
  expression: string;
  answer: number;
}

interface LiveFeedItem {
  id: string;
  type: 'join' | 'tournament_start' | 'winner';
  message: string;
  amount?: number;
  createdAt: string;
}

interface SpectatorAnswerReveal {
  id: string;
  phase: 'quiz' | 'prediction' | 'calcul_flash' | 'chronology' | 'devinette' | 'memory' | 'reflexe';
  username: string;
  value: string;
  createdAt: string;
}

interface PlayerAnswerProgressPayload {
  phase: 'quiz' | 'prediction' | 'calcul_flash' | 'chronology' | 'devinette' | 'memory' | 'reflexe';
  answered: number;
  total: number;
}

interface ActiveTournament {
  id: string;
  level: string;
  prize: number;
  players: PlayerState[];
  status: 'waiting' | 'countdown' | 'playing' | 'finished';
  currentRound: number;
  rounds: RoundType[];
  questions: Question[];
  devinettes: Devinette[];
  chronologyChallenges: ChronologyChallenge[];
  answers: Map<string, string>;
  predictions: Map<string, number>;
  timer?: ReturnType<typeof setTimeout>;
  questionIndex: number;
  secretNumber?: number;
  countdownEndsAt?: number;
  currentPhase?:
    | 'waiting'
    | 'countdown'
    | 'round_start'
    | 'quiz'
    | 'quiz_result'
    | 'prediction'
    | 'prediction_result'
    | 'calcul_flash'
    | 'calcul_flash_result'
    | 'chronology'
    | 'chronology_result'
    | 'devinette'
    | 'devinette_solved'
    | 'memory_show'
    | 'memory_input'
    | 'memory_result'
    | 'reflexe_ready'
    | 'reflexe_go'
    | 'reflexe_result'
    | 'round_end'
    | 'game_over';
  phaseEndsAt?: number;
  currentQuestionPayload?: Record<string, unknown>;
  currentQuestionResult?: Record<string, unknown>;
  currentPredictionPayload?: Record<string, unknown>;
  currentPredictionResult?: Record<string, unknown>;
  currentCalculPayload?: Record<string, unknown>;
  currentCalculResult?: Record<string, unknown>;
  currentChronologyPayload?: Record<string, unknown>;
  currentChronologyResult?: Record<string, unknown>;
  currentDevinettePayload?: Record<string, unknown>;
  currentDevinetteResult?: Record<string, unknown>;
  currentMemoryShowPayload?: Record<string, unknown>;
  currentMemoryInputPayload?: Record<string, unknown>;
  currentMemoryResult?: Record<string, unknown>;
  currentReflexReadyPayload?: Record<string, unknown>;
  currentReflexGoPayload?: Record<string, unknown>;
  currentReflexResult?: Record<string, unknown>;
  currentRoundEndPayload?: Record<string, unknown>;
  currentGameOverPayload?: Record<string, unknown>;
  reflexStartAt?: number;
  reflexLocked?: Set<string>;
  // Memory
  memorySequence?: string[];
  memorySubRound?: number;
  memoryAnswers?: Map<string, string[]>;
  calculOperations?: CalculFlashOperation[];
  calculIndex?: number;
  chronologyIndex?: number;
  spectatorAnswerReveal?: SpectatorAnswerReveal[];
  currentPlayerAnswerProgress?: PlayerAnswerProgressPayload;
}

// ── Gateway ───────────────────────────────────────────────────────────────────

@WebSocketGateway({ cors: { origin: '*' }, namespace: '/game' })
export class TournamentGateway implements OnGatewayDisconnect {
  @WebSocketServer() server: Server;

  private rooms = new Map<string, ActiveTournament>();
  private socketToRoom = new Map<string, string>();
  private userToSocket = new Map<string, string>();
  private spectatorToRoom = new Map<string, string>();
  private liveFeed: LiveFeedItem[] = [];

  constructor(
    private jwt: JwtService,
    private tournamentService: TournamentService,
  ) {}

  // ── Connexion / Auth ────────────────────────────────────────────────────────

  private verifyToken(token: string): { sub: string; email: string; username?: string } | null {
    try { return this.jwt.verify<{ sub: string; email: string; username?: string }>(token); } catch { return null; }
  }

  handleDisconnect(client: Socket) {
    // Spectateur qui quitte
    const spectatedRoom = this.spectatorToRoom.get(client.id);
    if (spectatedRoom) {
      this.spectatorToRoom.delete(client.id);
      this.emitLiveDashboard();
      return;
    }

    const roomId = this.socketToRoom.get(client.id);
    if (!roomId) return;
    const room = this.rooms.get(roomId);
    if (!room) return;

    const player = room.players.find(p => p.socketId === client.id);
    if (player) {
      player.socketId = '';
      if (this.userToSocket.get(player.userId) === client.id) {
        this.userToSocket.delete(player.userId);
      }
      if (room.status === 'waiting' || room.status === 'countdown') {
        this.server.to(roomId).emit('player_left', { username: player.username });
      }
    }
    this.socketToRoom.delete(client.id);
    this.emitLiveDashboard();
  }

  // ── Rejoindre un tournoi ────────────────────────────────────────────────────

  @SubscribeMessage('join_tournament')
  async onJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { token: string; level: string },
  ) {
    const payload = this.verifyToken(data.token);
    if (!payload) return client.emit('error', { message: 'Non autorisé' });

    const userId   = payload.sub;
    const config   = LEVEL_CONFIG[data.level];
    if (!config) return client.emit('error', { message: 'Niveau invalide' });

    const alreadyActiveRoom = this.findRoomByUser(userId);
    if (alreadyActiveRoom) {
      return this.restorePlayerConnection(client, alreadyActiveRoom, userId, data.level);
    }

    let result: any;
    try {
      result = await this.tournamentService.joinOrCreate(userId, (payload as any).username ?? userId, data.level);
    } catch (e: any) {
      return client.emit('error', { message: e.message });
    }

    const tournamentId = result.tournament.id;

    // Créer ou récupérer la room en mémoire
    if (!this.rooms.has(tournamentId)) {
      this.rooms.set(tournamentId, {
        id:            tournamentId,
        level:         data.level,
        prize:         config.prize,
        players:       [],
        status:        'waiting',
        currentRound:  0,
        rounds:        pickRounds(),
        questions:     shuffle([...QUIZ_QUESTIONS]).slice(0, 10),
        devinettes:    shuffle([...DEVINETTES]).slice(0, 5),
        chronologyChallenges: shuffle([...CHRONOLOGY_CHALLENGES]).slice(0, 3),
        answers:       new Map(),
        predictions:   new Map(),
        questionIndex: 0,
      });
    }

    const room = this.rooms.get(tournamentId)!;
    const username = result.player.username;

    this.replaceActiveSocket(userId, client);
    room.players.push({ userId, username, socketId: client.id, score: 0 });
    this.socketToRoom.set(client.id, tournamentId);
    client.join(tournamentId);
    room.currentPhase = room.status === 'countdown' ? 'countdown' : 'waiting';

    // Informer tout le lobby
    this.server.to(tournamentId).emit('lobby_update', {
      players:    room.players.map(p => ({ username: p.username, userId: p.userId })),
      count:      room.players.length,
      maxPlayers: config.maxPlayers,
    });
    this.pushLiveFeed({
      type: 'join',
      message: `${username} rejoint un tournoi ${data.level}`,
    });

    client.emit('joined', { tournamentId, prize: config.prize, level: data.level });

    // Démarrer dès que la salle est pleine OU après 90 secondes avec ≥ 2 joueurs
    if (room.players.length >= config.maxPlayers) {
      this.startCountdown(room, 5);
    } else if (room.players.length === 2) {
      this.startCountdown(room, 90);
    }
  }

  @SubscribeMessage('resume_tournament')
  onResume(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { token: string; tournamentId: string },
  ) {
    const payload = this.verifyToken(data.token);
    if (!payload) return client.emit('error', { message: 'Non autorisé' });

    const room = this.rooms.get(data.tournamentId);
    if (!room) return client.emit('error', { message: 'Tournoi introuvable ou terminé' });

    return this.restorePlayerConnection(client, room, payload.sub);
  }

  @SubscribeMessage('spectate_tournament')
  onSpectate(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { token: string; tournamentId: string },
  ) {
    const payload = this.verifyToken(data.token);
    if (!payload) return client.emit('spectate_error', { message: 'Non autorisé' });

    const room = this.rooms.get(data.tournamentId);
    if (!room || room.status === 'finished') {
      return client.emit('spectate_error', { message: 'Tournoi introuvable ou déjà terminé' });
    }

    this.spectatorToRoom.set(client.id, data.tournamentId);
    client.join(data.tournamentId);
    client.join(this.getSpectatorRoomId(data.tournamentId));

    client.emit('spectate_joined', {
      tournamentId: room.id,
      level: room.level,
      prize: room.prize,
      status: room.status,
      currentRound: room.currentRound,
      totalRounds: room.rounds.length,
      players: room.players.map(p => ({ username: p.username, score: p.score })),
    });

    this.emitCurrentState(client, room);
    if (room.spectatorAnswerReveal?.length) {
      client.emit('spectator_answer_snapshot', room.spectatorAnswerReveal);
    }
    this.emitLiveDashboard();
  }

  @SubscribeMessage('subscribe_live_dashboard')
  onSubscribeLiveDashboard(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { token?: string },
  ) {
    if (data.token) {
      const payload = this.verifyToken(data.token);
      if (!payload) return client.emit('error', { message: 'Non autorisé' });
    }

    client.join('live_dashboard');
    client.emit('live_snapshot', this.buildLiveDashboardPayload());
  }

  // ── Countdown puis départ ───────────────────────────────────────────────────

  private startCountdown(room: ActiveTournament, seconds: number) {
    if (room.status !== 'waiting') return;
    room.status = 'countdown';
    room.currentPhase = 'countdown';
    room.countdownEndsAt = Date.now() + seconds * 1000;
    if (room.timer) clearTimeout(room.timer);

    this.server.to(room.id).emit('countdown', { seconds });
    this.emitLiveDashboard();

    room.timer = setTimeout(() => {
      if (room.players.length < 2) {
        // Rembourser et annuler
        this.cancelTournament(room);
        return;
      }
      this.startRound(room);
    }, seconds * 1000);
  }

  private cancelTournament(room: ActiveTournament) {
    this.server.to(room.id).emit('tournament_cancelled', { reason: 'Pas assez de joueurs' });
    room.players.forEach((player) => {
      if (player.socketId) this.socketToRoom.delete(player.socketId);
      this.userToSocket.delete(player.userId);
    });
    this.rooms.delete(room.id);
    this.emitLiveDashboard();
  }

  // ── Rounds ──────────────────────────────────────────────────────────────────

  private async startRound(room: ActiveTournament) {
    if (room.currentRound >= room.rounds.length) {
      await this.endGame(room);
      return;
    }

    const type = room.rounds[room.currentRound];
    room.status    = 'playing';
    room.answers   = new Map();
    room.predictions = new Map();
    room.currentPhase = 'round_start';
    room.phaseEndsAt = Date.now() + 2000;
    room.currentQuestionPayload = undefined;
    room.currentQuestionResult = undefined;
    room.currentPredictionPayload = undefined;
    room.currentPredictionResult = undefined;
    room.currentCalculPayload = undefined;
    room.currentCalculResult = undefined;
    room.currentChronologyPayload = undefined;
    room.currentChronologyResult = undefined;
    room.currentDevinettePayload = undefined;
    room.currentDevinetteResult = undefined;
    room.currentMemoryShowPayload = undefined;
    room.currentMemoryInputPayload = undefined;
    room.currentMemoryResult = undefined;
    room.currentReflexReadyPayload = undefined;
    room.currentReflexGoPayload = undefined;
    room.currentReflexResult = undefined;
    room.currentRoundEndPayload = undefined;
    room.spectatorAnswerReveal = [];

    await this.tournamentService.markPlaying(room.id);

    this.server.to(room.id).emit('round_start', {
      round:      room.currentRound + 1,
      totalRounds: room.rounds.length,
      type,
    });
    if (room.currentRound === 0) {
      this.pushLiveFeed({
        type: 'tournament_start',
        message: `Tournoi lancé (${room.players.length} joueurs) - ${room.level}`,
      });
    } else {
      this.emitLiveDashboard();
    }

    if      (type === 'quiz')       this.runQuiz(room);
    else if (type === 'prediction') this.runPrediction(room);
    else if (type === 'calcul_flash') this.runCalculFlash(room);
    else if (type === 'chronology')   this.runChronology(room);
    else if (type === 'devinette')    this.runDevinettes(room);
    else if (type === 'memory')       this.runMemory(room);
    else if (type === 'reflexe')      this.runReflexe(room);
  }

  // ── Quiz ─────────────────────────────────────────────────────────────────────

  private runQuiz(room: ActiveTournament) {
    room.questionIndex = 0;
    this.sendNextQuestion(room);
  }

  private sendNextQuestion(room: ActiveTournament) {
    const q = room.questions[room.questionIndex];
    if (!q) {
      this.endRound(room, 'quiz');
      return;
    }

    room.answers = new Map();
    const payload = {
      id:             q.id,
      text:           q.text,
      options:        q.options,
      number:         room.questionIndex + 1,
      total:          room.questions.length,
      duration:       15,
    };
    room.currentPhase = 'quiz';
    room.phaseEndsAt = Date.now() + 15000;
    room.currentQuestionPayload = payload;
    this.server.to(room.id).emit('question', payload);
    this.emitPlayerAnswerProgress(room, 'quiz', 0);

    room.timer = setTimeout(() => {
      // Scorer les réponses
      const correct = q.answer;
      const now = Date.now();

      room.players.forEach(p => {
        const ans = room.answers.get(p.userId);
        if (ans?.split('|')[0] === correct) {
          const ts  = parseInt(ans.split('|')[1] ?? '0');
          const lag = Math.max(0, Math.min(15000, now - ts));
          const speedBonus = Math.floor((1 - lag / 15000) * 5);
          p.score += 10 + speedBonus;
        }
      });

      const resultPayload = {
        correctAnswer: correct,
        scores: room.players.map(p => ({ userId: p.userId, username: p.username, score: p.score })),
      };
      room.currentPhase = 'quiz_result';
      room.phaseEndsAt = Date.now() + 2000;
      room.currentQuestionResult = resultPayload;
      this.server.to(room.id).emit('question_result', resultPayload);

      room.questionIndex++;
      setTimeout(() => this.sendNextQuestion(room), 2000);
    }, 15000);
  }

  @SubscribeMessage('answer_quiz')
  onAnswerQuiz(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { questionId: string; answer: string },
  ) {
    const roomId = this.socketToRoom.get(client.id);
    if (!roomId) return;
    const room = this.rooms.get(roomId);
    if (!room) return;

    const player = room.players.find(p => p.socketId === client.id);
    if (!player || room.answers.has(player.userId)) return;

    // Stocker réponse + timestamp
    room.answers.set(player.userId, `${data.answer}|${Date.now()}`);
    this.emitPlayerAnswerProgress(room, 'quiz', room.answers.size);
    this.pushSpectatorAnswer(room, {
      phase: 'quiz',
      username: player.username,
      value: data.answer,
    });
  }

  // ── Prédiction de nombre ─────────────────────────────────────────────────────

  private runPrediction(room: ActiveTournament) {
    room.secretNumber = Math.floor(Math.random() * 1000) + 1;

    this.server.to(room.id).emit('prediction_start', {
      duration: 30,
      hint:     'Entre un nombre entre 1 et 1000',
    });
    room.currentPhase = 'prediction';
    room.phaseEndsAt = Date.now() + 30000;
    room.currentPredictionPayload = { duration: 30, hint: 'Entre un nombre entre 1 et 1000' };
    this.emitPlayerAnswerProgress(room, 'prediction', 0);

    room.timer = setTimeout(() => {
      const secret = room.secretNumber!;
      let closest = { userId: '', username: '', number: 0, distance: Infinity };

      room.predictions.forEach((num, userId) => {
        const dist = Math.abs(num - secret);
        if (dist < closest.distance) {
          const p = room.players.find(p => p.userId === userId);
          closest = { userId, username: p?.username ?? '', number: num, distance: dist };
        }
      });

      // Bonus points
      if (closest.userId) {
        const winner = room.players.find(p => p.userId === closest.userId);
        if (winner) winner.score += 50;

        room.players.forEach(p => {
          const num = room.predictions.get(p.userId);
          if (num !== undefined) {
            const dist = Math.abs(num - secret);
            const bonus = Math.max(0, Math.floor((1 - dist / 500) * 20));
            p.score += bonus;
          }
        });
      }

      const payload = {
        secretNumber: secret,
        closest,
        predictions: Array.from(room.predictions.entries()).map(([uid, num]) => ({
          username: room.players.find(p => p.userId === uid)?.username,
          number: num,
          distance: Math.abs(num - secret),
        })).sort((a, b) => a.distance - b.distance),
        scores: room.players.map(p => ({ userId: p.userId, username: p.username, score: p.score })),
      };
      room.currentPhase = 'prediction_result';
      room.phaseEndsAt = Date.now() + 4000;
      room.currentPredictionResult = payload;
      this.server.to(room.id).emit('prediction_result', payload);

      setTimeout(() => this.endRound(room, 'prediction'), 4000);
    }, 30000);
  }

  @SubscribeMessage('submit_prediction')
  onPrediction(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { number: number },
  ) {
    const roomId = this.socketToRoom.get(client.id);
    if (!roomId) return;
    const room = this.rooms.get(roomId);
    if (!room) return;

    const player = room.players.find(p => p.socketId === client.id);
    if (!player) return;

    const num = Math.max(1, Math.min(1000, Math.floor(data.number)));
    room.predictions.set(player.userId, num);
    this.emitPlayerAnswerProgress(room, 'prediction', room.predictions.size);
    this.pushSpectatorAnswer(room, {
      phase: 'prediction',
      username: player.username,
      value: String(num),
    });
    client.emit('prediction_received', { number: num });
  }

  // ── Calcul Flash ───────────────────────────────────────────────────────────

  private runCalculFlash(room: ActiveTournament) {
    room.calculOperations = Array.from({ length: 4 }, (_, index) => createCalculFlashOperation(index));
    room.calculIndex = 0;
    this.sendNextCalculFlash(room);
  }

  private sendNextCalculFlash(room: ActiveTournament) {
    const operation = room.calculOperations?.[room.calculIndex ?? 0];
    if (!operation) {
      this.endRound(room, 'calcul_flash');
      return;
    }

    room.answers = new Map();
    const payload = {
      id: operation.id,
      expression: operation.expression,
      number: (room.calculIndex ?? 0) + 1,
      total: room.calculOperations?.length ?? 4,
      duration: 10,
    };

    room.currentPhase = 'calcul_flash';
    room.phaseEndsAt = Date.now() + 10000;
    room.currentCalculPayload = payload;
    this.server.to(room.id).emit('calcul_flash', payload);
    this.emitPlayerAnswerProgress(room, 'calcul_flash', 0);

    room.timer = setTimeout(() => {
      const now = Date.now();

      room.players.forEach((player) => {
        const rawAnswer = room.answers.get(player.userId);
        if (!rawAnswer) return;

        const [value, answeredAtRaw] = rawAnswer.split('|');
        const answeredAt = parseInt(answeredAtRaw ?? '0', 10);
        const submitted = Number(value);
        if (Number.isNaN(submitted) || submitted !== operation.answer) return;

        const lag = Math.max(0, Math.min(10000, now - answeredAt));
        const speedBonus = Math.floor((1 - lag / 10000) * 10);
        player.score += 15 + speedBonus;
      });

      const resultPayload = {
        expression: operation.expression,
        correctAnswer: operation.answer,
        answers: room.players.map((player) => {
          const rawAnswer = room.answers.get(player.userId);
          const submitted = rawAnswer ? Number(rawAnswer.split('|')[0]) : null;
          return {
            userId: player.userId,
            username: player.username,
            answer: Number.isNaN(submitted) ? null : submitted,
            correct: submitted === operation.answer,
            score: player.score,
          };
        }),
      };

      room.currentPhase = 'calcul_flash_result';
      room.phaseEndsAt = Date.now() + 2500;
      room.currentCalculResult = resultPayload;
      this.server.to(room.id).emit('calcul_flash_result', resultPayload);

      room.calculIndex = (room.calculIndex ?? 0) + 1;
      setTimeout(() => this.sendNextCalculFlash(room), 2500);
    }, 10000);
  }

  @SubscribeMessage('answer_calcul_flash')
  onCalculFlash(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { operationId: string; answer: number },
  ) {
    const roomId = this.socketToRoom.get(client.id);
    if (!roomId) return;
    const room = this.rooms.get(roomId);
    if (!room || room.currentPhase !== 'calcul_flash') return;

    const player = room.players.find((item) => item.socketId === client.id);
    const operation = room.calculOperations?.[room.calculIndex ?? 0];
    if (!player || !operation || operation.id !== data.operationId || room.answers.has(player.userId)) return;

    const submitted = Math.trunc(Number(data.answer));
    if (Number.isNaN(submitted)) return;

    room.answers.set(player.userId, `${submitted}|${Date.now()}`);
    this.emitPlayerAnswerProgress(room, 'calcul_flash', room.answers.size);
    this.pushSpectatorAnswer(room, {
      phase: 'calcul_flash',
      username: player.username,
      value: String(submitted),
    });
    client.emit('calcul_flash_received');
  }

  // ── Ordre Chronologique ────────────────────────────────────────────────────

  private runChronology(room: ActiveTournament) {
    room.chronologyIndex = 0;
    this.sendNextChronology(room);
  }

  private sendNextChronology(room: ActiveTournament) {
    const challenge = room.chronologyChallenges[room.chronologyIndex ?? 0];
    if (!challenge) {
      this.endRound(room, 'chronology');
      return;
    }

    room.answers = new Map();
    const payload = {
      id: challenge.id,
      title: challenge.title,
      number: (room.chronologyIndex ?? 0) + 1,
      total: room.chronologyChallenges.length,
      duration: 25,
      events: shuffle([...challenge.events]).map((event) => ({
        id: event.id,
        label: event.label,
      })),
    };

    room.currentPhase = 'chronology';
    room.phaseEndsAt = Date.now() + 25000;
    room.currentChronologyPayload = payload;
    this.server.to(room.id).emit('chronology_start', payload);
    this.emitPlayerAnswerProgress(room, 'chronology', 0);

    room.timer = setTimeout(() => {
      const correctOrder = challenge.events
        .slice()
        .sort((a, b) => a.year - b.year);
      const correctIds = correctOrder.map((event) => event.id);
      const now = Date.now();

      room.players.forEach((player) => {
        const raw = room.answers.get(player.userId);
        if (!raw) return;

        const [serializedOrder, answeredAtRaw] = raw.split('|');
        const orderIds = serializedOrder.split(',');
        const answeredAt = parseInt(answeredAtRaw ?? '0', 10);
        const correctPositions = orderIds.reduce((count, eventId, index) => (
          correctIds[index] === eventId ? count + 1 : count
        ), 0);

        player.score += correctPositions * 10;
        if (correctPositions === correctIds.length) {
          const lag = Math.max(0, Math.min(25000, now - answeredAt));
          const speedBonus = Math.floor((1 - lag / 25000) * 10);
          player.score += 15 + speedBonus;
        }
      });

      const resultPayload = {
        title: challenge.title,
        correctOrder: correctOrder.map((event) => ({
          id: event.id,
          label: event.label,
          year: event.year,
        })),
        results: room.players.map((player) => {
          const raw = room.answers.get(player.userId);
          const orderIds = raw ? raw.split('|')[0].split(',') : [];
          const answer = orderIds
            .map((id) => challenge.events.find((event) => event.id === id))
            .filter((event): event is ChronologyChallenge['events'][number] => Boolean(event))
            .map((event) => event.label);
          const correctPositions = orderIds.reduce((count, eventId, index) => (
            correctIds[index] === eventId ? count + 1 : count
          ), 0);

          return {
            userId: player.userId,
            username: player.username,
            answer,
            correctPositions,
            total: correctIds.length,
            perfect: correctPositions === correctIds.length,
            score: player.score,
          };
        }).sort((a, b) => b.score - a.score),
      };

      room.currentPhase = 'chronology_result';
      room.phaseEndsAt = Date.now() + 4000;
      room.currentChronologyResult = resultPayload;
      this.server.to(room.id).emit('chronology_result', resultPayload);

      room.chronologyIndex = (room.chronologyIndex ?? 0) + 1;
      setTimeout(() => this.sendNextChronology(room), 4000);
    }, 25000);
  }

  @SubscribeMessage('answer_chronology')
  onChronology(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { challengeId: string; orderedIds: string[] },
  ) {
    const roomId = this.socketToRoom.get(client.id);
    if (!roomId) return;
    const room = this.rooms.get(roomId);
    if (!room || room.currentPhase !== 'chronology') return;

    const player = room.players.find((item) => item.socketId === client.id);
    const challenge = room.chronologyChallenges[room.chronologyIndex ?? 0];
    if (!player || !challenge || challenge.id !== data.challengeId || room.answers.has(player.userId)) return;

    const allowedIds = new Set(challenge.events.map((event) => event.id));
    const submitted = data.orderedIds.filter((id, index, arr) => allowedIds.has(id) && arr.indexOf(id) === index);
    if (submitted.length !== challenge.events.length) return;

    room.answers.set(player.userId, `${submitted.join(',')}|${Date.now()}`);
    this.emitPlayerAnswerProgress(room, 'chronology', room.answers.size);
    this.pushSpectatorAnswer(room, {
      phase: 'chronology',
      username: player.username,
      value: submitted
        .map((id) => challenge.events.find((event) => event.id === id)?.label)
        .filter((label): label is string => Boolean(label))
        .join(' -> '),
    });
    client.emit('chronology_received');
  }

  // ── Devinettes ───────────────────────────────────────────────────────────────

  private devinetteIndex = 0;

  private runDevinettes(room: ActiveTournament) {
    this.devinetteIndex = 0;
    this.sendNextDevinette(room);
  }

  private sendNextDevinette(room: ActiveTournament) {
    const d = room.devinettes[this.devinetteIndex];
    if (!d) {
      this.endRound(room, 'devinette');
      return;
    }

    room.answers = new Map();
    const payload = {
      id:       d.id,
      text:     d.text,
      hint:     d.hint ?? null,
      number:   this.devinetteIndex + 1,
      total:    room.devinettes.length,
      duration: 45,
    };
    room.currentPhase = 'devinette';
    room.phaseEndsAt = Date.now() + 45000;
    room.currentDevinettePayload = payload;
    this.server.to(room.id).emit('devinette', payload);
    this.emitPlayerAnswerProgress(room, 'devinette', 0);

    let solved = false;
    room.timer = setTimeout(() => {
      if (!solved) {
        this.server.to(room.id).emit('devinette_timeout', { answer: d.answer });
        room.currentPhase = 'devinette_solved';
        room.phaseEndsAt = Date.now() + 2000;
        room.currentDevinetteResult = { answer: d.answer, winner: null };
        this.devinetteIndex++;
        setTimeout(() => this.sendNextDevinette(room), 2000);
      }
    }, 45000);

    // On surveille les réponses en temps réel via onAnswerDevinette
    (room as any)._devinetteSolveCallback = (userId: string, username: string) => {
      solved = true;
      if (room.timer) clearTimeout(room.timer);

      const winner = room.players.find(p => p.userId === userId);
      if (winner) winner.score += 30;

      const solvedPayload = {
        winner: username,
        answer: d.answer,
        scores: room.players.map(p => ({ userId: p.userId, username: p.username, score: p.score })),
      };
      room.currentPhase = 'devinette_solved';
      room.phaseEndsAt = Date.now() + 3000;
      room.currentDevinetteResult = solvedPayload;
      this.server.to(room.id).emit('devinette_solved', solvedPayload);

      this.devinetteIndex++;
      setTimeout(() => this.sendNextDevinette(room), 3000);
    };
  }

  @SubscribeMessage('answer_devinette')
  onDevinette(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { devinetteId: string; answer: string },
  ) {
    const roomId = this.socketToRoom.get(client.id);
    if (!roomId) return;
    const room = this.rooms.get(roomId);
    if (!room) return;

    const player = room.players.find(p => p.socketId === client.id);
    if (!player) return;

    const d = room.devinettes[this.devinetteIndex];
    if (!d || d.id !== data.devinetteId) return;
    if (room.answers.has(player.userId)) return;
    room.answers.set(player.userId, data.answer);
    this.emitPlayerAnswerProgress(room, 'devinette', room.answers.size);
    this.pushSpectatorAnswer(room, {
      phase: 'devinette',
      username: player.username,
      value: data.answer.trim(),
    });

    const normalized = data.answer.toLowerCase().trim().replace(/[^a-zàâéèêëîïôùûü ]/g, '');
    const accepted   = d.acceptedAnswers.map(a => a.toLowerCase().trim());

    if (accepted.includes(normalized)) {
      const cb = (room as any)._devinetteSolveCallback;
      if (cb) cb(player.userId, player.username);
    } else {
      client.emit('wrong_answer', { devinetteId: data.devinetteId });
    }
  }

  // ── Memory Séquence ──────────────────────────────────────────────────────────

  private runMemory(room: ActiveTournament) {
    room.memorySubRound = 0;
    this.sendMemorySubRound(room);
  }

  private sendMemorySubRound(room: ActiveTournament) {
    const sub = room.memorySubRound!;
    if (sub >= 3) { this.endRound(room, 'memory'); return; }

    const len = 4 + sub * 2;
    const seq = Array.from({ length: len }, () => COLORS[Math.floor(Math.random() * COLORS.length)]);
    room.memorySequence  = seq;
    room.memoryAnswers   = new Map();

    const showPayload = {
      sequence:     seq.map(c => COLOR_EMOJI[c]),
      subRound:     sub + 1,
      totalSub:     3,
      showDuration: 3,
    };
    room.currentPhase = 'memory_show';
    room.phaseEndsAt = Date.now() + 3000;
    room.currentMemoryShowPayload = showPayload;
    this.server.to(room.id).emit('memory_show', showPayload);

    // Après 3 sec d'affichage → phase de saisie
    room.timer = setTimeout(() => {
      const inputPayload = { length: len, duration: 20 };
      room.currentPhase = 'memory_input';
      room.phaseEndsAt = Date.now() + 20000;
      room.currentMemoryInputPayload = inputPayload;
      this.server.to(room.id).emit('memory_input', inputPayload);
      this.emitPlayerAnswerProgress(room, 'memory', 0);
      room.timer = setTimeout(() => this.scoreMemorySubRound(room), 20000);
    }, 3000);
  }

  private scoreMemorySubRound(room: ActiveTournament) {
    if (room.timer) { clearTimeout(room.timer); room.timer = undefined; }
    const seq = room.memorySequence!;
    const len = seq.length;

    room.players.forEach(p => {
      const ans = room.memoryAnswers?.get(p.userId) ?? [];
      let correct = 0;
      seq.forEach((c, i) => { if (ans[i] === c) correct++; });
      p.score += Math.round((correct / len) * 40);
      if (correct === len) p.score += 10;
    });

    const resultPayload = {
      sequence: seq.map(c => ({ color: c, emoji: COLOR_EMOJI[c] })),
      results: room.players.map(p => {
        const ans = room.memoryAnswers?.get(p.userId) ?? [];
        return {
          userId:   p.userId,
          username: p.username,
          score:    p.score,
          answer:   ans.map(c => COLOR_EMOJI[c] ?? c),
          correct:  seq.filter((c, i) => ans[i] === c).length,
          total:    len,
        };
      }).sort((a, b) => b.score - a.score),
    };
    room.currentPhase = 'memory_result';
    room.phaseEndsAt = Date.now() + 4000;
    room.currentMemoryResult = resultPayload;
    this.server.to(room.id).emit('memory_result', resultPayload);

    room.memorySubRound!++;
    setTimeout(() => this.sendMemorySubRound(room), 4000);
  }

  @SubscribeMessage('answer_memory')
  onMemoryAnswer(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { sequence: string[] },
  ) {
    const roomId = this.socketToRoom.get(client.id);
    if (!roomId) return;
    const room = this.rooms.get(roomId);
    if (!room || !room.memoryAnswers) return;

    const player = room.players.find(p => p.socketId === client.id);
    if (!player || room.memoryAnswers.has(player.userId)) return;

    const valid = data.sequence.filter(c => COLORS.includes(c));
    room.memoryAnswers.set(player.userId, valid);
    this.emitPlayerAnswerProgress(room, 'memory', room.memoryAnswers.size);
    this.pushSpectatorAnswer(room, {
      phase: 'memory',
      username: player.username,
      value: valid.map((color) => COLOR_EMOJI[color] ?? color).join(' '),
    });
    client.emit('memory_received');

    // Tous les joueurs ont répondu → scorer immédiatement
    if (room.memoryAnswers.size === room.players.length) {
      this.scoreMemorySubRound(room);
    }
  }

  // ── Réflexe ────────────────────────────────────────────────────────────────

  private runReflexe(room: ActiveTournament) {
    const randomDelay = 2000 + Math.floor(Math.random() * 3000);
    room.reflexLocked = new Set();
    room.reflexStartAt = undefined;
    room.currentPhase = 'reflexe_ready';
    room.phaseEndsAt = Date.now() + randomDelay;
    room.currentReflexReadyPayload = { waitHint: 'Attends le signal...' };

    this.server.to(room.id).emit('reflexe_ready', room.currentReflexReadyPayload);

    room.timer = setTimeout(() => {
      const duration = 8;
      room.reflexStartAt = Date.now();
      room.currentPhase = 'reflexe_go';
      room.phaseEndsAt = room.reflexStartAt + duration * 1000;
      room.currentReflexGoPayload = { duration };
      this.server.to(room.id).emit('reflexe_go', room.currentReflexGoPayload);
      this.emitPlayerAnswerProgress(room, 'reflexe', 0);

      room.timer = setTimeout(() => {
        this.emitReflexResult(room, null, null);
      }, duration * 1000);
    }, randomDelay);
  }

  @SubscribeMessage('answer_reflexe')
  onReflexe(
    @ConnectedSocket() client: Socket,
  ) {
    const roomId = this.socketToRoom.get(client.id);
    if (!roomId) return;
    const room = this.rooms.get(roomId);
    if (!room) return;

    const player = room.players.find(p => p.socketId === client.id);
    if (!player) return;

    if (room.currentPhase === 'reflexe_ready') {
      if (room.reflexLocked?.has(player.userId)) return;
      room.reflexLocked?.add(player.userId);
      player.score = Math.max(0, player.score - 5);
      this.emitPlayerAnswerProgress(room, 'reflexe', room.reflexLocked?.size ?? 0);
      this.pushSpectatorAnswer(room, {
        phase: 'reflexe',
        username: player.username,
        value: 'Faux départ',
      });
      client.emit('reflexe_false_start');
      return;
    }

    if (room.currentPhase !== 'reflexe_go' || !room.reflexStartAt) return;
    if (room.reflexLocked?.has(player.userId)) return;

    const reactionTime = Date.now() - room.reflexStartAt;
    const points = Math.max(20, 60 - Math.floor(reactionTime / 15));
    player.score += points;
    this.emitPlayerAnswerProgress(room, 'reflexe', (room.reflexLocked?.size ?? 0) + 1);
    this.pushSpectatorAnswer(room, {
      phase: 'reflexe',
      username: player.username,
      value: `${reactionTime} ms`,
    });

    if (room.timer) clearTimeout(room.timer);
    this.emitReflexResult(room, player.userId, reactionTime);
  }

  private emitReflexResult(room: ActiveTournament, winnerId: string | null, reactionTime: number | null) {
    const winner = winnerId ? room.players.find((player) => player.userId === winnerId) : null;
    const payload = {
      winner: winner ? winner.username : null,
      reactionTime,
      falseStarts: room.players
        .filter((player) => room.reflexLocked?.has(player.userId))
        .map((player) => player.username),
      scores: room.players.map((player) => ({
        userId: player.userId,
        username: player.username,
        score: player.score,
      })),
    };

    room.currentPhase = 'reflexe_result';
    room.phaseEndsAt = Date.now() + 2500;
    room.currentReflexResult = payload;
    this.server.to(room.id).emit('reflexe_result', payload);
    setTimeout(() => this.endRound(room, 'reflexe'), 2500);
  }

  // ── Fin de round ─────────────────────────────────────────────────────────────

  private endRound(room: ActiveTournament, type: RoundType) {
    const sorted = [...room.players].sort((a, b) => b.score - a.score);

    const payload = {
      round:    room.currentRound + 1,
      type,
      ranking:  sorted.map((p, i) => ({ rank: i + 1, username: p.username, score: p.score })),
    };
    room.currentPhase = 'round_end';
    room.phaseEndsAt = Date.now() + 5000;
    room.currentRoundEndPayload = payload;
    this.server.to(room.id).emit('round_end', payload);
    this.emitLiveDashboard();

    room.currentRound++;
    setTimeout(() => this.startRound(room), 5000);
  }

  // ── Fin du jeu ───────────────────────────────────────────────────────────────

  private async endGame(room: ActiveTournament) {
    room.status = 'finished';
    const sorted = [...room.players].sort((a, b) => b.score - a.score);
    const winner = sorted[0];

    const scoreMap: Record<string, number> = {};
    room.players.forEach(p => { scoreMap[p.userId] = p.score; });

    await this.tournamentService.markFinished(room.id, winner.userId, scoreMap);
    await this.tournamentService.creditWinner(winner.userId, room.prize);

    this.server.to(room.id).emit('game_over', {
      ranking: sorted.map((p, i) => ({ rank: i + 1, username: p.username, score: p.score })),
      winner:  { username: winner.username, prize: room.prize },
    });
    this.pushLiveFeed({
      type: 'winner',
      message: `${winner.username} vient de gagner ${room.prize.toLocaleString()} XAF`,
      amount: room.prize,
    });
    room.currentPhase = 'game_over';
    room.currentGameOverPayload = {
      ranking: sorted.map((p, i) => ({ rank: i + 1, username: p.username, score: p.score })),
      winner: { username: winner.username, prize: room.prize },
    };

    setTimeout(() => {
      this.rooms.delete(room.id);
      room.players.forEach(p => {
        if (p.socketId) this.socketToRoom.delete(p.socketId);
        this.userToSocket.delete(p.userId);
      });
      this.emitLiveDashboard();
    }, 10000);
  }

  private replaceActiveSocket(userId: string, client: Socket) {
    const previousSocketId = this.userToSocket.get(userId);
    if (previousSocketId && previousSocketId !== client.id) {
      this.server.to(previousSocketId).emit('session_replaced');
      const previousSocket = this.server.sockets.sockets.get(previousSocketId);
      previousSocket?.disconnect(true);
    }
    this.userToSocket.set(userId, client.id);
  }

  private findRoomByUser(userId: string) {
    for (const room of this.rooms.values()) {
      if (room.players.some((player) => player.userId === userId)) return room;
    }
    return null;
  }

  private restorePlayerConnection(client: Socket, room: ActiveTournament, userId: string, levelHint?: string) {
    const player = room.players.find((item) => item.userId === userId);
    if (!player) return client.emit('error', { message: 'Joueur introuvable dans ce tournoi' });
    if (levelHint && room.level !== levelHint) return client.emit('error', { message: 'Niveau invalide' });

    this.replaceActiveSocket(userId, client);
    if (player.socketId) this.socketToRoom.delete(player.socketId);
    player.socketId = client.id;
    this.socketToRoom.set(client.id, room.id);
    client.join(room.id);

    client.emit('joined', { tournamentId: room.id, prize: room.prize, level: room.level, resumed: true });
    this.server.to(room.id).emit('lobby_update', {
      players: room.players.map(p => ({ username: p.username, userId: p.userId })),
      count: room.players.length,
      maxPlayers: LEVEL_CONFIG[room.level]?.maxPlayers ?? room.players.length,
    });
    this.emitLiveDashboard();
    this.emitCurrentState(client, room);
  }

  private emitCurrentState(client: Socket, room: ActiveTournament) {
    const remaining = room.phaseEndsAt ? Math.max(1, Math.ceil((room.phaseEndsAt - Date.now()) / 1000)) : null;

    if (room.currentPhase === 'countdown' && room.countdownEndsAt) {
      client.emit('countdown', { seconds: Math.max(1, Math.ceil((room.countdownEndsAt - Date.now()) / 1000)) });
      return;
    }

    if (room.currentPhase === 'round_start') {
      client.emit('round_start', {
        round: room.currentRound + 1,
        totalRounds: room.rounds.length,
        type: room.rounds[room.currentRound],
      });
      return;
    }

    if (room.currentPhase === 'quiz' && room.currentQuestionPayload) {
      if (room.currentPlayerAnswerProgress) client.emit('player_answer_progress', room.currentPlayerAnswerProgress);
      client.emit('question', { ...room.currentQuestionPayload, duration: remaining ?? 1 });
      return;
    }

    if (room.currentPhase === 'quiz_result' && room.currentQuestionResult) {
      client.emit('question_result', room.currentQuestionResult);
      return;
    }

    if (room.currentPhase === 'prediction' && room.currentPredictionPayload) {
      if (room.currentPlayerAnswerProgress) client.emit('player_answer_progress', room.currentPlayerAnswerProgress);
      client.emit('prediction_start', { ...room.currentPredictionPayload, duration: remaining ?? 1 });
      return;
    }

    if (room.currentPhase === 'prediction_result' && room.currentPredictionResult) {
      client.emit('prediction_result', room.currentPredictionResult);
      return;
    }

    if (room.currentPhase === 'calcul_flash' && room.currentCalculPayload) {
      if (room.currentPlayerAnswerProgress) client.emit('player_answer_progress', room.currentPlayerAnswerProgress);
      client.emit('calcul_flash', { ...room.currentCalculPayload, duration: remaining ?? 1 });
      return;
    }

    if (room.currentPhase === 'calcul_flash_result' && room.currentCalculResult) {
      client.emit('calcul_flash_result', room.currentCalculResult);
      return;
    }

    if (room.currentPhase === 'chronology' && room.currentChronologyPayload) {
      if (room.currentPlayerAnswerProgress) client.emit('player_answer_progress', room.currentPlayerAnswerProgress);
      client.emit('chronology_start', { ...room.currentChronologyPayload, duration: remaining ?? 1 });
      return;
    }

    if (room.currentPhase === 'chronology_result' && room.currentChronologyResult) {
      client.emit('chronology_result', room.currentChronologyResult);
      return;
    }

    if (room.currentPhase === 'devinette' && room.currentDevinettePayload) {
      if (room.currentPlayerAnswerProgress) client.emit('player_answer_progress', room.currentPlayerAnswerProgress);
      client.emit('devinette', { ...room.currentDevinettePayload, duration: remaining ?? 1 });
      return;
    }

    if (room.currentPhase === 'devinette_solved' && room.currentDevinetteResult) {
      if (room.currentDevinetteResult.winner) {
        client.emit('devinette_solved', room.currentDevinetteResult);
      } else {
        client.emit('devinette_timeout', room.currentDevinetteResult);
      }
      return;
    }

    if (room.currentPhase === 'memory_show' && room.currentMemoryShowPayload) {
      client.emit('memory_show', room.currentMemoryShowPayload);
      return;
    }

    if (room.currentPhase === 'memory_input' && room.currentMemoryInputPayload) {
      if (room.currentPlayerAnswerProgress) client.emit('player_answer_progress', room.currentPlayerAnswerProgress);
      client.emit('memory_input', { ...room.currentMemoryInputPayload, duration: remaining ?? 1 });
      return;
    }

    if (room.currentPhase === 'memory_result' && room.currentMemoryResult) {
      client.emit('memory_result', room.currentMemoryResult);
      return;
    }

    if (room.currentPhase === 'reflexe_ready' && room.currentReflexReadyPayload) {
      client.emit('reflexe_ready', room.currentReflexReadyPayload);
      return;
    }

    if (room.currentPhase === 'reflexe_go' && room.currentReflexGoPayload) {
      if (room.currentPlayerAnswerProgress) client.emit('player_answer_progress', room.currentPlayerAnswerProgress);
      client.emit('reflexe_go', { ...room.currentReflexGoPayload, duration: remaining ?? 1 });
      return;
    }

    if (room.currentPhase === 'reflexe_result' && room.currentReflexResult) {
      client.emit('reflexe_result', room.currentReflexResult);
      return;
    }

    if (room.currentPhase === 'round_end' && room.currentRoundEndPayload) {
      client.emit('round_end', room.currentRoundEndPayload);
      return;
    }

    if (room.currentPhase === 'game_over' && room.currentGameOverPayload) {
      client.emit('game_over', room.currentGameOverPayload);
    }
  }

  private getSpectatorRoomId(tournamentId: string) {
    return `spectators:${tournamentId}`;
  }

  private pushSpectatorAnswer(
    room: ActiveTournament,
    entry: Omit<SpectatorAnswerReveal, 'id' | 'createdAt'>,
  ) {
    const payload: SpectatorAnswerReveal = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      createdAt: new Date().toISOString(),
      ...entry,
    };

    room.spectatorAnswerReveal = [...(room.spectatorAnswerReveal ?? []), payload].slice(-12);
    this.server.to(this.getSpectatorRoomId(room.id)).emit('spectator_answer_reveal', payload);
  }

  private emitPlayerAnswerProgress(
    room: ActiveTournament,
    phase: PlayerAnswerProgressPayload['phase'],
    answered: number,
  ) {
    const payload: PlayerAnswerProgressPayload = {
      phase,
      answered,
      total: room.players.length,
    };

    room.currentPlayerAnswerProgress = payload;
    this.server.to(room.id).emit('player_answer_progress', payload);
  }

  private pushLiveFeed(item: Omit<LiveFeedItem, 'id' | 'createdAt'>) {
    const feedItem: LiveFeedItem = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      createdAt: new Date().toISOString(),
      ...item,
    };

    this.liveFeed = [feedItem, ...this.liveFeed].slice(0, 20);
    this.server.to('live_dashboard').emit('live_feed', feedItem);
    this.emitLiveDashboard();
  }

  private emitLiveDashboard() {
    this.server.to('live_dashboard').emit('live_snapshot', this.buildLiveDashboardPayload());
  }

  private buildLiveDashboardPayload() {
    const matches = Array.from(this.rooms.values())
      .filter((room) => room.status === 'playing' || room.status === 'countdown' || room.status === 'waiting')
      .map((room) => {
        const spectatorCount = Array.from(this.spectatorToRoom.values()).filter(id => id === room.id).length;
        return {
          id: room.id,
          level: room.level,
          prize: room.prize,
          status: room.status,
          playerCount: room.players.length,
          activePlayers: room.players.filter((player) => Boolean(player.socketId)).length,
          currentRound: room.status === 'playing' ? room.currentRound + 1 : 0,
          totalRounds: room.rounds.length,
          spectatorCount,
        };
      })
      .sort((a, b) => {
        const aWeight = a.status === 'playing' ? 0 : a.status === 'countdown' ? 1 : 2;
        const bWeight = b.status === 'playing' ? 0 : b.status === 'countdown' ? 1 : 2;
        return aWeight - bWeight;
      });

    const activePlayers = Array.from(this.rooms.values()).reduce((count, room) => (
      count + room.players.filter((player) => Boolean(player.socketId)).length
    ), 0);

    const recentWinners = this.liveFeed
      .filter((item) => item.type === 'winner')
      .slice(0, 5)
      .map((item) => ({
        message: item.message,
        amount: item.amount ?? 0,
        createdAt: item.createdAt,
      }));

    return {
      stats: {
        activeMatches: matches.filter((match) => match.status === 'playing').length,
        queuedMatches: matches.filter((match) => match.status !== 'playing').length,
        activePlayers,
        livePayout: recentWinners.reduce((sum, item) => sum + item.amount, 0),
      },
      matches: matches.slice(0, 8),
      recentWinners,
      feed: this.liveFeed.slice(0, 12),
    };
  }
}

// ── Utils ─────────────────────────────────────────────────────────────────────

function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Retourne les 4 rounds dans un ordre aléatoire */
function pickRounds(): RoundType[] {
  return shuffle(['quiz', 'prediction', 'devinette', 'memory', 'reflexe', 'calcul_flash', 'chronology'] as RoundType[]);
}

function createCalculFlashOperation(index: number): CalculFlashOperation {
  const operators = ['+', '-', 'x'] as const;
  const operator = operators[Math.floor(Math.random() * operators.length)];

  let left = 0;
  let right = 0;
  let answer = 0;

  if (operator === '+') {
    left = randomInt(8 + index * 4, 35 + index * 8);
    right = randomInt(6, 30 + index * 4);
    answer = left + right;
  } else if (operator === '-') {
    left = randomInt(20 + index * 5, 60 + index * 8);
    right = randomInt(5, Math.max(6, left - 4));
    answer = left - right;
  } else {
    left = randomInt(3, 9 + index);
    right = randomInt(2, 10 + index);
    answer = left * right;
  }

  return {
    id: `calc_${index}_${left}_${operator}_${right}`,
    expression: `${left} ${operator} ${right}`,
    answer,
  };
}

function randomInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
