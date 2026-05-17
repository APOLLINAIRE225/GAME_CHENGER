// ── Auth ──────────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  username: string;
  email: string;
  phone?: string | null;
  role: 'user' | 'admin' | 'super_admin' | 'staff';
}

// ── Wallet ────────────────────────────────────────────────────────────────────

export interface WalletTransaction {
  id: string;
  type: string;
  direction: 'credit' | 'debit';
  amount: number;
  balance_after: number;
  description: string | null;
  created_at: string;
}

export interface Deposit {
  id: string;
  amount: number;
  provider?: 'manual' | 'cinetpay';
  reference?: string | null;
  method: string;
  channel?: string | null;
  currency?: string;
  transaction_ref: string | null;
  transaction_code?: string | null;
  payer_phone?: string | null;
  recipient_phone?: string | null;
  recipient_name?: string | null;
  tier: string | null;
  status: 'initiated' | 'pending' | 'pending_verification' | 'approved' | 'rejected' | 'cancelled' | 'expired';
  expires_at?: string | null;
  submitted_at?: string | null;
  approved_at?: string | null;
  rejected_at?: string | null;
  created_at: string;
  updated_at?: string;
  admin_note?: string | null;
  rejection_reason?: string | null;
  profile?: {
    id?: string;
    username: string;
    email: string;
    phone?: string | null;
    role?: string;
    created_at?: string;
  };
}

export interface Withdrawal {
  id: string;
  amount: number;
  method: string;
  payout_number: string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  created_at: string;
  updated_at?: string;
  admin_note?: string | null;
  transaction_ref?: string | null;
  profile?: {
    id?: string;
    username: string;
    email: string;
    phone?: string | null;
    role?: string;
    created_at?: string;
  };
}

export interface MatchHistory {
  id: string;
  tournament_id: string;
  level: string;
  mise: number;
  prize: number;
  score: number;
  rank: number;
  result: 'win' | 'loss';
  created_at: string;
}

export interface LeaderboardEntry {
  rank: number;
  username: string;
  wins: number;
  total_won: number;
}

export interface AdminStats {
  total_balance_in_wallets: number;
  deposits: {
    approved_total: number;
    approved_count: number;
    pending_count: number;
    rejected_count: number;
  };
  withdrawals: {
    approved_total: number;
    approved_count: number;
    pending_count: number;
    rejected_count: number;
  };
  user_count: number;
  total_matches_played: number;
}

export interface AdminUser {
  id: string;
  username: string;
  email: string;
  phone?: string | null;
  role: string;
  balance: number;
  created_at: string;
}

export interface AdminUserSummary {
  profile: {
    id: string;
    username: string;
    email: string;
    phone?: string | null;
    role: string;
    created_at: string;
  };
  balance: number;
  deposits: {
    total: number;
    count: number;
  };
  withdrawals: {
    total: number;
    count: number;
  };
  tournaments: {
    played: number;
    wins: number;
    losses: number;
    total_mise: number;
    total_won: number;
  };
  recent_transactions: WalletTransaction[];
}

export interface YouTubeTaskClaim {
  status: string;
  attempt_count: number;
  open_token?: string | null;
  opened_at?: string | null;
  verified_at?: string | null;
  rewarded_at?: string | null;
  revoked_at?: string | null;
  revocation_reason?: string | null;
  heartbeat_count?: number;
  behavior_score?: number | null;
  risk_score?: number | null;
  risk_status?: string | null;
  risk_reasons?: string[];
  review_required?: boolean;
  cooling_until?: string | null;
}

export interface YouTubeTask {
  id: string;
  title: string;
  description?: string | null;
  youtube_url: string;
  thumbnail_url?: string | null;
  reward_amount: number;
  verification_type: string;
  status: string;
  starts_at?: string | null;
  ends_at?: string | null;
  max_claims?: number | null;
  max_attempts_per_user: number;
  min_seconds_before_verify: number;
  claim?: YouTubeTaskClaim | null;
  claim_count?: number;
  rewarded_count?: number;
  suspicious_count?: number;
  secret_code_configured?: boolean;
  secret_code_admin_value?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface AdminYouTubeTaskClaim {
  id: string;
  task_id: string;
  user_id: string;
  username?: string | null;
  email?: string | null;
  status: string;
  attempt_count: number;
  opened_at?: string | null;
  verified_at?: string | null;
  rewarded_at?: string | null;
  revoked_at?: string | null;
  revocation_reason?: string | null;
  submitted_code?: string | null;
  opened_ip?: string | null;
  claim_ip?: string | null;
  open_token_present?: boolean;
  heartbeat_count?: number;
  first_heartbeat_at?: string | null;
  last_heartbeat_at?: string | null;
  device_fingerprint_open?: string | null;
  device_fingerprint_claim?: string | null;
  open_context?: Record<string, unknown> | null;
  verify_context?: Record<string, unknown> | null;
  behavior_metrics?: Record<string, unknown> | null;
  behavior_score?: number | null;
  risk_score?: number | null;
  risk_status?: string | null;
  review_required?: boolean;
  cooling_until?: string | null;
  suspicious: boolean;
  risk_level: 'low' | 'medium' | 'high';
  risk_reasons: string[];
}

export interface YouTubeTaskAudit {
  task: YouTubeTask;
  claims: AdminYouTubeTaskClaim[];
}

// ── Tournoi ───────────────────────────────────────────────────────────────────

export type TournamentLevel = 'V1' | 'V2' | 'V3' | 'V4' | 'V5';

export const LEVEL_CONFIG: Record<TournamentLevel, { mise: number; prize: number; maxPlayers: number }> = {
  V1: { mise: 500,   prize: 2500,  maxPlayers: 6 },
  V2: { mise: 2000,  prize: 10000, maxPlayers: 6 },
  V3: { mise: 5000,  prize: 25000, maxPlayers: 6 },
  V4: { mise: 10000, prize: 60000, maxPlayers: 7 },
  V5: { mise: 0, prize: 0, maxPlayers: 1 },
};

export type SpinWheelRewardType = 'coins' | 'xp' | 'free_spin' | 'cashback' | 'multiplier' | 'jackpot';

export interface SpinWheelSegment {
  index: number;
  key: string;
  label: string;
  rewardType: SpinWheelRewardType;
  color: string;
}

export interface SpinWheelStatus {
  balance: number;
  xp: number;
  vipLevel: number;
  spinsAvailable: number;
  freeSpinAvailableAt: string | null;
  freeSpinReady: boolean;
  streakCount: number;
  totalSpins: number;
  username: string;
  nextStreakReward: SpinWheelStreakReward | null;
  streakRewards: SpinWheelStreakReward[];
  spinPacks: SpinWheelPurchasePack[];
  wheel: SpinWheelSegment[];
}

export interface SpinWheelStreakReward {
  day: number;
  label: string;
  bonusCoins: number;
  bonusSpins: number;
}

export interface SpinWheelPurchasePack {
  key: string;
  label: string;
  cost: number;
  spins: number;
  badge?: string;
}

export interface SpinWheelReward {
  type: SpinWheelRewardType;
  amount: number;
  label: string;
}

export interface SpinWheelSpinResult {
  spinId: string;
  reward: SpinWheelReward;
  segmentIndex: number;
  balance: number;
  xp: number;
  vipLevel: number;
  spinsAvailable: number;
  freeSpinAvailableAt: string | null;
  streakCount: number;
  streakBonus?: SpinWheelStreakReward | null;
}

export interface SpinWheelHistoryEntry {
  id: string;
  segmentKey: string;
  rewardType: SpinWheelRewardType;
  rewardLabel: string;
  rewardValue: number;
  vipMultiplier: number;
  createdAt: string;
  metadata?: Record<string, unknown> | null;
}

export interface SpinWheelLeaderboardEntry {
  rank: number;
  username: string;
  totalRewards: number;
  totalSpins: number;
  vipLevel: number;
}

export interface SpinWheelPurchaseResult {
  balance: number;
  spinsAvailable: number;
  purchasedPack: SpinWheelPurchasePack;
}

export interface MarketplaceProduct {
  id: string;
  name: string;
  description?: string | null;
  unit: string;
  unitPrice: number;
  stockQuantity: number;
  imageUrl?: string | null;
  store: {
    id: string;
    name: string;
  };
}

export interface MarketplaceStore {
  slug: string;
  sourceSlug: string;
  id: string;
  name: string;
  address?: string | null;
  code?: string | null;
  productCount: number;
  heroProduct?: MarketplaceProduct | null;
}

export interface MarketplaceOffer {
  id: string;
  type: 'flash_deal' | 'low_stock' | 'featured_product';
  badge: string;
  title: string;
  subtitle: string;
  price: number;
  currency: string;
  stock: number;
  imageUrl?: string | null;
  store: {
    id: string;
    name: string;
    slug: string;
  };
  product: MarketplaceProduct;
}

export interface MarketplaceSnapshot {
  source: 'heartbeat';
  connected: boolean;
  stores: MarketplaceStore[];
  featuredOffers: MarketplaceOffer[];
}

export interface MarketplaceStoreDetails {
  slug: string;
  source: 'heartbeat';
  store: {
    id: string;
    name: string;
    address?: string | null;
    code?: string | null;
  };
  products: MarketplaceProduct[];
}

export interface MarketplaceOrderResult {
  message: string;
  order_number: string | null;
  order_id?: string | null;
  store_slug: string;
  payment_method: 'wallet' | 'external';
  total: number;
  wallet_balance: number | null;
}

export interface MarketplaceLoyaltyReward {
  milestone: number;
  reward_amount: number;
  qualifying_order_count: number;
  created_at?: string;
}

export interface MarketplaceLoyaltyStatus {
  eligible_orders: number;
  reward_currency: string;
  granted_rewards: MarketplaceLoyaltyReward[];
  next_reward: { milestone: number; rewardAmount: number } | null;
  newly_granted?: Array<{ milestone: number; reward_amount: number }>;
  sync_message?: string;
}

export interface MarketplaceOrderHistoryItem {
  id: string;
  order_number: string;
  customer_name?: string | null;
  customer_phone?: string | null;
  customer_email?: string | null;
  status: 'pending' | 'confirmed' | 'rejected' | 'delivered';
  currency: string;
  total: number;
  payment_method?: 'wallet' | 'external';
  notes?: string | null;
  staff_notes?: string | null;
  created_at?: string | null;
  source: 'online' | 'pme';
  store_slug: string;
  items?: MarketplaceOrderItem[];
  metadata?: Record<string, unknown> | null;
}

export interface MarketplaceOrderItem {
  product_id?: string;
  product_name: string;
  unit_price: number;
  quantity: number;
  image_url?: string | null;
  line_total?: number;
}

export interface MarketplaceOrdersResponse {
  orders: MarketplaceOrderHistoryItem[];
  sync_message?: string;
}

// ── Socket.IO — Types de rounds ───────────────────────────────────────────────

export type RoundType =
  | 'quiz'
  | 'prediction'
  | 'calcul_flash'
  | 'chronology'
  | 'devinette'
  | 'memory'
  | 'reflexe';

export type GamePhase =
  | 'waiting'
  | 'round_start'
  | 'quiz'
  | 'quiz_result'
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
  | 'prediction'
  | 'prediction_result'
  | 'round_end'
  | 'game_over';

// ── Socket.IO — Payloads reçus du serveur ─────────────────────────────────────

export interface PlayerScore {
  userId: string;
  username: string;
  score: number;
}

export interface RankingEntry {
  rank: number;
  username: string;
  score: number;
}

export interface JoinedPayload {
  tournamentId: string;
  prize: number;
  level: string;
  resumed?: boolean;
}

export interface LobbyUpdatePayload {
  players: { username: string; userId: string }[];
  count: number;
  maxPlayers: number;
}

export interface CountdownPayload {
  seconds: number;
}

export interface RoundStartPayload {
  round: number;
  totalRounds: number;
  type: RoundType;
}

export interface QuestionPayload {
  id: string;
  text: string;
  options: string[];
  number: number;
  total: number;
  duration: number;
}

export interface QuestionResultPayload {
  correctAnswer: string;
  scores: PlayerScore[];
}

export interface PredictionStartPayload {
  duration: number;
  hint: string;
}

export interface PredictionEntry {
  username: string;
  number: number;
  distance: number;
}

export interface PredictionResultPayload {
  secretNumber: number;
  closest?: PredictionEntry;
  predictions?: PredictionEntry[];
  scores: PlayerScore[];
}

export interface CalculFlashPayload {
  id: string;
  expression: string;
  number: number;
  total: number;
  duration: number;
}

export interface CalculFlashAnswerEntry {
  userId: string;
  username: string;
  answer: number | null;
  correct: boolean;
  score: number;
}

export interface CalculFlashResultPayload {
  expression: string;
  correctAnswer: number;
  answers: CalculFlashAnswerEntry[];
}

export interface ChronologyEvent {
  id: string;
  label: string;
}

export interface ChronologyStartPayload {
  id: string;
  title: string;
  number: number;
  total: number;
  duration: number;
  events: ChronologyEvent[];
}

export interface ChronologyResultEntry {
  userId: string;
  username: string;
  answer: string[];
  correctPositions: number;
  total: number;
  perfect: boolean;
  score: number;
}

export interface ChronologyResultPayload {
  title: string;
  correctOrder: { id: string; label: string; year: number }[];
  results: ChronologyResultEntry[];
}

export interface DevinettePayload {
  id: string;
  text: string;
  hint?: string | null;
  number: number;
  total: number;
  duration: number;
}

export interface DevinetteSolvedPayload {
  winner: string;
  answer: string;
  scores: PlayerScore[];
}

export interface MemoryShowPayload {
  sequence: string[];
  subRound: number;
  totalSub: number;
  showDuration: number;
}

export interface MemoryInputPayload {
  length: number;
  duration: number;
}

export interface MemoryResultEntry {
  userId: string;
  username: string;
  score: number;
  answer: string[];
  correct: number;
  total: number;
}

export interface MemoryResultPayload {
  sequence: { color: string; emoji: string }[];
  results: MemoryResultEntry[];
}

export interface ReflexReadyPayload {
  waitHint: string;
}

export interface ReflexGoPayload {
  duration: number;
}

export interface ReflexResultPayload {
  winner: string | null;
  reactionTime: number | null;
  falseStarts: string[];
  scores: PlayerScore[];
}

export interface RoundEndPayload {
  round: number;
  ranking: RankingEntry[];
}

export interface GameOverPayload {
  ranking: RankingEntry[];
  winner?: { username: string; prize: number };
}

export interface PlayerAnswerProgressPayload {
  phase: RoundType;
  answered: number;
  total: number;
}

// ── Socket.IO — Live Dashboard ────────────────────────────────────────────────

export interface LiveMatch {
  id: string;
  level: string;
  prize: number;
  status: 'waiting' | 'countdown' | 'playing';
  playerCount: number;
  activePlayers: number;
  currentRound: number;
  totalRounds: number;
  spectatorCount: number;
}

export interface LiveFeedItem {
  id: string;
  type: 'join' | 'tournament_start' | 'winner';
  message: string;
  amount?: number;
  createdAt: string;
}

export interface LiveSnapshotPayload {
  stats: {
    activeMatches: number;
    queuedMatches: number;
    activePlayers: number;
    livePayout: number;
  };
  matches: LiveMatch[];
  recentWinners: { message: string; amount: number; createdAt: string }[];
  feed: LiveFeedItem[];
}
