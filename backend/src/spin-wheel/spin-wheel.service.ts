import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Wallet } from '../entities/wallet.entity';
import { WalletTransaction } from '../entities/wallet-transaction.entity';
import { Profile } from '../entities/profile.entity';
import { SpinWheelState } from '../entities/spin-wheel-state.entity';
import { SpinWheelHistory } from '../entities/spin-wheel-history.entity';
import {
  SPIN_WHEEL_DAILY_COOLDOWN_HOURS,
  SPIN_WHEEL_PAYOUT_FACTOR,
  SPIN_WHEEL_PURCHASE_PACKS,
  SPIN_WHEEL_SEGMENTS,
  SPIN_WHEEL_STREAK_REWARDS,
  SpinWheelSegment,
} from './spin-wheel.config';

@Injectable()
export class SpinWheelService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(SpinWheelState)
    private readonly states: Repository<SpinWheelState>,
    @InjectRepository(SpinWheelHistory)
    private readonly history: Repository<SpinWheelHistory>,
    @InjectRepository(Wallet)
    private readonly wallets: Repository<Wallet>,
    @InjectRepository(WalletTransaction)
    private readonly transactions: Repository<WalletTransaction>,
    @InjectRepository(Profile)
    private readonly profiles: Repository<Profile>,
  ) {}

  async getStatus(userId: string) {
    const [state, wallet, profile] = await Promise.all([
      this.getOrCreateState(userId),
      this.wallets.findOne({ where: { user_id: userId } }),
      this.profiles.findOne({ where: { id: userId } }),
    ]);

    if (!wallet) throw new NotFoundException('Wallet introuvable');
    if (!profile) throw new NotFoundException('Profil introuvable');

    const freeSpinReady = this.isFreeSpinReady(state);

    return {
      balance: Number(wallet.balance),
      xp: state.xp,
      vipLevel: state.vip_level,
      spinsAvailable: state.spins_available,
      freeSpinAvailableAt: state.free_spin_available_at,
      freeSpinReady,
      streakCount: state.streak_count,
      totalSpins: state.total_spins,
      username: profile.username,
      nextStreakReward: this.getNextStreakReward(state.streak_count),
      streakRewards: SPIN_WHEEL_STREAK_REWARDS,
      spinPacks: SPIN_WHEEL_PURCHASE_PACKS,
      wheel: SPIN_WHEEL_SEGMENTS.map((segment, index) => ({
        index,
        key: segment.key,
        label: segment.label,
        rewardType: segment.rewardType,
        color: segment.color,
      })),
    };
  }

  async getHistory(userId: string, limit = 20) {
    const rows = await this.history.find({
      where: { user_id: userId },
      order: { created_at: 'DESC' },
      take: Math.min(Math.max(limit, 1), 50),
    });

    return rows.map((row) => ({
      id: row.id,
      segmentKey: row.segment_key,
      rewardType: row.reward_type,
      rewardLabel: row.reward_label,
      rewardValue: Number(row.reward_value),
      vipMultiplier: Number(row.vip_multiplier),
      createdAt: row.created_at,
      metadata: row.metadata ?? null,
    }));
  }

  async purchaseSpins(userId: string, packKey: string) {
    return this.dataSource.transaction(async (manager) => {
      const pack = SPIN_WHEEL_PURCHASE_PACKS.find((item) => item.key === packKey);
      if (!pack) throw new BadRequestException('Pack de spins introuvable');

      let state = await manager.findOne(SpinWheelState, {
        where: { user_id: userId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!state) {
        state = manager.create(SpinWheelState, {
          user_id: userId,
          xp: 0,
          vip_level: 0,
          spins_available: 0,
          streak_count: 0,
          total_spins: 0,
          free_spin_available_at: null,
          last_spin_at: null,
        });
        await manager.save(state);
      }

      const wallet = await manager.findOne(Wallet, {
        where: { user_id: userId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!wallet) throw new NotFoundException('Wallet introuvable');
      if (Number(wallet.balance) < pack.cost) {
        throw new BadRequestException('Solde insuffisant pour acheter ce pack de spins');
      }

      await this.debitWallet(manager, wallet, userId, pack.cost, {
        type: 'spin_wheel_spin_pack',
        description: `Achat pack spins ${pack.label}`,
        reference: pack.key,
        metadata: { spins_added: pack.spins },
      });

      state.spins_available += pack.spins;
      await manager.save(state);

      return {
        balance: Number(wallet.balance),
        spinsAvailable: state.spins_available,
        purchasedPack: pack,
      };
    });
  }

  async getLeaderboard(limit = 20) {
    const rows = await this.history
      .createQueryBuilder('history')
      .innerJoin(Profile, 'profile', 'profile.id = history.user_id')
      .innerJoin(SpinWheelState, 'state', 'state.user_id = history.user_id')
      .select('profile.username', 'username')
      .addSelect('COALESCE(SUM(history.reward_value), 0)', 'totalRewards')
      .addSelect('COUNT(history.id)', 'totalSpins')
      .addSelect('MAX(state.vip_level)', 'vipLevel')
      .groupBy('profile.username')
      .addGroupBy('history.user_id')
      .orderBy('COALESCE(SUM(history.reward_value), 0)', 'DESC')
      .addOrderBy('COUNT(history.id)', 'DESC')
      .limit(Math.min(Math.max(limit, 1), 50))
      .getRawMany();

    return rows.map((row, index) => ({
      rank: index + 1,
      username: row.username,
      totalRewards: Number(row.totalRewards ?? 0),
      totalSpins: Number(row.totalSpins ?? 0),
      vipLevel: Number(row.vipLevel ?? 0),
    }));
  }

  async spin(userId: string) {
    return this.dataSource.transaction(async (manager) => {
      let state = await manager.findOne(SpinWheelState, {
        where: { user_id: userId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!state) {
        state = manager.create(SpinWheelState, {
          user_id: userId,
          xp: 0,
          vip_level: 0,
          spins_available: 0,
          streak_count: 0,
          total_spins: 0,
          free_spin_available_at: null,
          last_spin_at: null,
        });
        await manager.save(state);
        state = await manager.findOne(SpinWheelState, {
          where: { user_id: userId },
          lock: { mode: 'pessimistic_write' },
        });
      }

      if (!state) throw new NotFoundException('Etat de roue introuvable');

      const wallet = await manager.findOne(Wallet, {
        where: { user_id: userId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!wallet) throw new NotFoundException('Wallet introuvable');

      const freeSpinReady = this.isFreeSpinReady(state);
      if (state.spins_available <= 0 && !freeSpinReady) {
        throw new BadRequestException('Aucun spin disponible pour le moment');
      }

      let streakBonus: {
        day: number;
        label: string;
        bonusCoins: number;
        bonusSpins: number;
      } | null = null;

      if (state.spins_available > 0) {
        state.spins_available -= 1;
      } else {
        if (this.isStreakExpired(state)) {
          state.streak_count = 0;
        }
        state.free_spin_available_at = this.computeNextDailySpinAt();
        state.streak_count += 1;
        streakBonus = await this.applyStreakBonusIfNeeded(manager, wallet, state);
      }

      const vipMultiplier = this.getVipMultiplier(state.vip_level);
      const segment = this.pickSegment();
      const segmentIndex = SPIN_WHEEL_SEGMENTS.findIndex((item) => item.key === segment.key);

      const reward = await this.applyReward(manager, wallet, state, segment, vipMultiplier);

      state.total_spins += 1;
      state.last_spin_at = new Date();
      state.xp += reward.xpAwarded;
      if (state.xp >= 1000 && state.vip_level < 3) {
        state.vip_level += 1;
        state.xp = state.xp - 1000;
      }

      await manager.save(state);

      const history = manager.create(SpinWheelHistory, {
        user_id: userId,
        segment_key: segment.key,
        reward_type: segment.rewardType,
        reward_label: reward.label,
        reward_value: reward.value,
        vip_multiplier: vipMultiplier,
        metadata: reward.metadata,
      });
      await manager.save(history);

      return {
        spinId: history.id,
        reward: {
          type: segment.rewardType,
          amount: reward.value,
          label: reward.label,
        },
        segmentIndex,
        balance: Number(wallet.balance),
        xp: state.xp,
        vipLevel: state.vip_level,
        spinsAvailable: state.spins_available,
        freeSpinAvailableAt: state.free_spin_available_at,
        streakCount: state.streak_count,
        streakBonus,
      };
    });
  }

  private async getOrCreateState(userId: string) {
    let state = await this.states.findOne({ where: { user_id: userId } });
    if (state) return state;

    state = this.states.create({
      user_id: userId,
      xp: 0,
      vip_level: 0,
      spins_available: 0,
      streak_count: 0,
      total_spins: 0,
      free_spin_available_at: null,
      last_spin_at: null,
    });
    return this.states.save(state);
  }

  private isFreeSpinReady(state: SpinWheelState) {
    if (!state.free_spin_available_at) return true;
    return state.free_spin_available_at.getTime() <= Date.now();
  }

  private isStreakExpired(state: SpinWheelState) {
    if (!state.free_spin_available_at) return false;
    const expiry = state.free_spin_available_at.getTime() + SPIN_WHEEL_DAILY_COOLDOWN_HOURS * 60 * 60 * 1000;
    return Date.now() > expiry;
  }

  private computeNextDailySpinAt() {
    const next = new Date();
    next.setHours(next.getHours() + SPIN_WHEEL_DAILY_COOLDOWN_HOURS);
    return next;
  }

  private getVipMultiplier(vipLevel: number) {
    return vipLevel >= 3 ? 1.15 : vipLevel === 2 ? 1.1 : vipLevel === 1 ? 1.05 : 1;
  }

  private getNextStreakReward(streakCount: number) {
    return (
      SPIN_WHEEL_STREAK_REWARDS.find((reward) => reward.day > streakCount) ??
      SPIN_WHEEL_STREAK_REWARDS[SPIN_WHEEL_STREAK_REWARDS.length - 1] ??
      null
    );
  }

  private pickSegment() {
    const total = SPIN_WHEEL_SEGMENTS.reduce((sum, item) => sum + item.weight, 0);
    let roll = Math.random() * total;
    for (const segment of SPIN_WHEEL_SEGMENTS) {
      roll -= segment.weight;
      if (roll <= 0) return segment;
    }
    return SPIN_WHEEL_SEGMENTS[0];
  }

  private async applyReward(
    manager: any,
    wallet: Wallet,
    state: SpinWheelState,
    segment: SpinWheelSegment,
    vipMultiplier: number,
  ) {
    const baseXp = 24;

    if (segment.rewardType === 'free_spin') {
      state.spins_available += 1;
      return {
        value: 1,
        label: 'Free Spin',
        xpAwarded: baseXp,
        metadata: { spins_added: 1 },
      };
    }

    if (segment.rewardType === 'xp') {
      const xpAward = Math.round(segment.value * vipMultiplier);
      return {
        value: xpAward,
        label: `+${xpAward} XP`,
        xpAwarded: baseXp + xpAward,
        metadata: { xp_only: true },
      };
    }

    if (segment.rewardType === 'multiplier') {
      const bonusCoins = Math.round(700 * SPIN_WHEEL_PAYOUT_FACTOR * vipMultiplier);
      await this.creditWallet(manager, wallet, state.user_id, bonusCoins, {
        type: 'spin_wheel_multiplier',
        description: 'Spin & Win x2 Bonus',
        reference: segment.key,
        metadata: { multiplier: segment.value },
      });
      return {
        value: bonusCoins,
        label: `x${segment.value} Bonus`,
        xpAwarded: baseXp + 40,
        metadata: { multiplier: segment.value, bonus_coins: bonusCoins },
      };
    }

    if (segment.rewardType === 'cashback') {
      const recentDebit = await manager
        .createQueryBuilder(WalletTransaction, 'tx')
        .select('COALESCE(SUM(tx.amount), 0)', 'amount')
        .where('tx.user_id = :userId', { userId: state.user_id })
        .andWhere('tx.direction = :direction', { direction: 'debit' })
        .andWhere("tx.created_at >= NOW() - INTERVAL '7 days'")
        .getRawOne();

      const debitAmount = Number(recentDebit?.amount ?? 0);
      const cashback = Math.max(
        160,
        Math.min(1200, Math.round(debitAmount * (segment.value / 100) * SPIN_WHEEL_PAYOUT_FACTOR * vipMultiplier)),
      );
      await this.creditWallet(manager, wallet, state.user_id, cashback, {
        type: 'spin_wheel_cashback',
        description: `Spin & Win Cashback ${segment.value}%`,
        reference: segment.key,
        metadata: { recent_debit: debitAmount },
      });

      return {
        value: cashback,
        label: `Cashback ${segment.value}%`,
        xpAwarded: baseXp + 28,
        metadata: { percent: segment.value, recent_debit: debitAmount },
      };
    }

    const coins = Math.round(segment.value * vipMultiplier);
    await this.creditWallet(manager, wallet, state.user_id, coins, {
      type: segment.rewardType === 'jackpot' ? 'spin_wheel_jackpot' : 'spin_wheel_coins',
      description: segment.rewardType === 'jackpot' ? 'Spin & Win Jackpot' : 'Spin & Win Reward',
      reference: segment.key,
      metadata: { base_value: segment.value, vip_multiplier: vipMultiplier },
    });

    return {
      value: coins,
      label: segment.rewardType === 'jackpot' ? `Jackpot +${coins}` : `+${coins} Coins`,
      xpAwarded: baseXp + Math.round(coins / 25),
      metadata: { coins },
    };
  }

  private async creditWallet(
    manager: any,
    wallet: Wallet,
    userId: string,
    amount: number,
    options: { type: string; description: string; reference: string; metadata?: Record<string, unknown> },
  ) {
    wallet.balance = Number(wallet.balance) + amount;
    await manager.save(wallet);

    const transaction = manager.create(WalletTransaction, {
      user_id: userId,
      type: options.type,
      direction: 'credit',
      amount,
      balance_after: Number(wallet.balance),
      reference: options.reference,
      description: options.description,
      metadata: options.metadata ?? null,
    });
    await manager.save(transaction);
  }

  private async debitWallet(
    manager: any,
    wallet: Wallet,
    userId: string,
    amount: number,
    options: { type: string; description: string; reference: string; metadata?: Record<string, unknown> },
  ) {
    wallet.balance = Number(wallet.balance) - amount;
    await manager.save(wallet);

    const transaction = manager.create(WalletTransaction, {
      user_id: userId,
      type: options.type,
      direction: 'debit',
      amount,
      balance_after: Number(wallet.balance),
      reference: options.reference,
      description: options.description,
      metadata: options.metadata ?? null,
    });
    await manager.save(transaction);
  }

  private async applyStreakBonusIfNeeded(manager: any, wallet: Wallet, state: SpinWheelState) {
    const reward = SPIN_WHEEL_STREAK_REWARDS.find((item) => item.day === state.streak_count);
    if (!reward) return null;

    if (reward.bonusCoins > 0) {
      await this.creditWallet(manager, wallet, state.user_id, reward.bonusCoins, {
        type: 'spin_wheel_streak_bonus',
        description: `Spin & Win ${reward.label}`,
        reference: `streak_day_${reward.day}`,
        metadata: { bonus_spins: reward.bonusSpins },
      });
    }

    if (reward.bonusSpins > 0) {
      state.spins_available += reward.bonusSpins;
    }

    if (reward.day >= 7) {
      state.streak_count = 0;
    }

    return {
      day: reward.day,
      label: reward.label,
      bonusCoins: reward.bonusCoins,
      bonusSpins: reward.bonusSpins,
    };
  }
}
