export type SpinWheelRewardType = 'coins' | 'xp' | 'free_spin' | 'cashback' | 'multiplier' | 'jackpot';

export type SpinWheelSegment = {
  key: string;
  label: string;
  rewardType: SpinWheelRewardType;
  value: number;
  weight: number;
  color: string;
};

export type SpinWheelStreakReward = {
  day: number;
  label: string;
  bonusCoins: number;
  bonusSpins: number;
};

export type SpinWheelSpinPackage = {
  key: string;
  label: string;
  cost: number;
  spins: number;
  badge?: string;
};

export const SPIN_WHEEL_PAYOUT_FACTOR = 0.8;

export const SPIN_WHEEL_SEGMENTS: SpinWheelSegment[] = [
  { key: 'coins_200', label: '+200 Coins', rewardType: 'coins', value: 200, weight: 40, color: '#22D3EE' },
  { key: 'coins_400', label: '+400 Coins', rewardType: 'coins', value: 400, weight: 12, color: '#38BDF8' },
  { key: 'xp_100', label: '+100 XP', rewardType: 'xp', value: 100, weight: 18, color: '#A78BFA' },
  { key: 'free_spin', label: 'Free Spin', rewardType: 'free_spin', value: 1, weight: 8, color: '#F59E0B' },
  { key: 'cashback_5', label: 'Cashback 5%', rewardType: 'cashback', value: 5, weight: 10, color: '#34D399' },
  { key: 'multiplier_2', label: 'x2 Bonus', rewardType: 'multiplier', value: 2, weight: 7, color: '#8B5CF6' },
  { key: 'coins_1200', label: '+1 200 Coins', rewardType: 'coins', value: 1200, weight: 4, color: '#FB7185' },
  { key: 'jackpot', label: 'Jackpot', rewardType: 'jackpot', value: 4000, weight: 1, color: '#FACC15' },
];

export const SPIN_WHEEL_DAILY_COOLDOWN_HOURS = 24;

export const SPIN_WHEEL_STREAK_REWARDS: SpinWheelStreakReward[] = [
  { day: 3, label: 'Streak Day 3', bonusCoins: 320, bonusSpins: 1 },
  { day: 7, label: 'Streak Day 7', bonusCoins: 1440, bonusSpins: 2 },
];

export const SPIN_WHEEL_PURCHASE_PACKS: SpinWheelSpinPackage[] = [
  { key: 'pack_500', label: '1 Chance', cost: 500, spins: 1 },
  { key: 'pack_1000', label: '2 Chances', cost: 1000, spins: 2, badge: 'Best value' },
  { key: 'pack_2500', label: '6 Chances', cost: 2500, spins: 6 },
  { key: 'pack_5000', label: '13 Chances', cost: 5000, spins: 13, badge: 'Pro pack' },
];
