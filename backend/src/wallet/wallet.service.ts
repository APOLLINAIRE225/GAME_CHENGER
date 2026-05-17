import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Wallet } from '../entities/wallet.entity';
import { WalletTransaction } from '../entities/wallet-transaction.entity';
import { Withdrawal } from '../entities/withdrawal.entity';
import { Tournament } from '../entities/tournament.entity';
import { TournamentPlayer } from '../entities/tournament-player.entity';
import { Profile } from '../entities/profile.entity';
import { Deposit } from '../entities/deposit.entity';
import { CreateWithdrawalDto } from './dto/create-withdrawal.dto';

const ADMIN_ROLES = new Set(['admin', 'super_admin', 'staff']);

interface WalletMoveOptions {
  type: string;
  reference?: string;
  description?: string;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class WalletService {
  constructor(
    @InjectRepository(Wallet) private wallets: Repository<Wallet>,
    @InjectRepository(WalletTransaction) private transactions: Repository<WalletTransaction>,
    @InjectRepository(Withdrawal) private withdrawals: Repository<Withdrawal>,
    @InjectRepository(Tournament) private tournaments: Repository<Tournament>,
    @InjectRepository(TournamentPlayer) private players: Repository<TournamentPlayer>,
    @InjectRepository(Profile) private profiles: Repository<Profile>,
    @InjectRepository(Deposit) private deposits: Repository<Deposit>,
  ) {}

  async getBalance(userId: string) {
    const wallet = await this.wallets.findOne({ where: { user_id: userId } });
    if (!wallet) throw new NotFoundException('Wallet introuvable');
    return { balance: Number(wallet.balance) };
  }

  async credit(userId: string, amount: number, options: WalletMoveOptions = { type: 'credit' }) {
    const wallet = await this.wallets.findOne({ where: { user_id: userId } });
    if (!wallet) throw new NotFoundException('Wallet introuvable');
    wallet.balance = Number(wallet.balance) + amount;
    await this.wallets.save(wallet);
    await this.recordTransaction(userId, 'credit', amount, Number(wallet.balance), options);
    return { balance: wallet.balance };
  }

  async debit(userId: string, amount: number, options: WalletMoveOptions = { type: 'debit' }) {
    const wallet = await this.wallets.findOne({ where: { user_id: userId } });
    if (!wallet) throw new NotFoundException('Wallet introuvable');
    if (Number(wallet.balance) < amount) throw new BadRequestException('Solde insuffisant');
    wallet.balance = Number(wallet.balance) - amount;
    await this.wallets.save(wallet);
    await this.recordTransaction(userId, 'debit', amount, Number(wallet.balance), options);
    return { balance: wallet.balance };
  }

  async forceDebit(userId: string, amount: number, options: WalletMoveOptions = { type: 'admin_force_debit' }) {
    const wallet = await this.wallets.findOne({ where: { user_id: userId } });
    if (!wallet) throw new NotFoundException('Wallet introuvable');
    wallet.balance = Number(wallet.balance) - amount;
    await this.wallets.save(wallet);
    await this.recordTransaction(userId, 'debit', amount, Number(wallet.balance), options);
    return { balance: wallet.balance };
  }

  async getTransactions(userId: string) {
    return this.transactions.find({
      where: { user_id: userId },
      order: { created_at: 'DESC' },
      take: 50,
    });
  }

  async createWithdrawal(userId: string, dto: CreateWithdrawalDto) {
    if (!dto.payout_number.trim()) {
      throw new BadRequestException('Le numéro de retrait est requis');
    }
    const wallet = await this.wallets.findOne({ where: { user_id: userId } });
    if (!wallet) throw new NotFoundException('Wallet introuvable');
    if (Number(wallet.balance) < dto.amount) {
      throw new BadRequestException('Solde insuffisant');
    }

    const withdrawal = this.withdrawals.create({
      user_id: userId,
      amount: dto.amount,
      method: dto.method,
      payout_number: dto.payout_number.trim(),
      status: 'pending',
      admin_note: dto.note?.trim() || null!,
    });

    await this.withdrawals.save(withdrawal);

    return {
      message: 'Retrait soumis — en attente de validation admin',
      withdrawal,
    };
  }

  async getUserWithdrawals(userId: string) {
    return this.withdrawals.find({
      where: { user_id: userId },
      order: { created_at: 'DESC' },
    });
  }

  async getWithdrawalById(userId: string, role: string, withdrawalId: string) {
    const withdrawal = await this.withdrawals.findOne({
      where: { id: withdrawalId },
      relations: ADMIN_ROLES.has(role) ? ['profile'] : [],
    });
    if (!withdrawal) throw new NotFoundException('Retrait introuvable');
    if (!ADMIN_ROLES.has(role) && withdrawal.user_id !== userId) {
      throw new ForbiddenException('Accès refusé');
    }
    return withdrawal;
  }

  async cancelWithdrawal(userId: string, withdrawalId: string) {
    const withdrawal = await this.withdrawals.findOne({ where: { id: withdrawalId } });
    if (!withdrawal) throw new NotFoundException('Retrait introuvable');
    if (withdrawal.user_id !== userId) throw new ForbiddenException('Accès refusé');
    if (withdrawal.status !== 'pending') {
      throw new BadRequestException("Cette demande ne peut plus être annulée");
    }

    withdrawal.status = 'cancelled';
    withdrawal.admin_note = 'Annulé par utilisateur';
    await this.withdrawals.save(withdrawal);

    return { success: true };
  }

  async getPendingWithdrawals() {
    return this.withdrawals.find({
      where: { status: 'pending' },
      relations: ['profile'],
      order: { created_at: 'DESC' },
    });
  }

  async getAllWithdrawals(status?: string) {
    const where: Record<string, string> = {};
    if (status && status !== 'all') where.status = status;
    return this.withdrawals.find({
      where,
      relations: ['profile'],
      order: { created_at: 'DESC' },
      take: 300,
    });
  }

  async approveWithdrawal(withdrawalId: string, adminNote = '', transactionRef = '') {
    const withdrawal = await this.withdrawals.findOne({ where: { id: withdrawalId } });
    if (!withdrawal) throw new NotFoundException('Retrait introuvable');
    if (withdrawal.status !== 'pending') throw new BadRequestException('Ce retrait est déjà traité');

    await this.debit(withdrawal.user_id, Number(withdrawal.amount), {
      type: 'withdrawal',
      reference: withdrawal.id,
      description: `Retrait ${withdrawal.method.toUpperCase()} validé`,
      metadata: {
        payout_number: withdrawal.payout_number,
        transaction_ref: transactionRef || null,
      },
    });

    withdrawal.status = 'approved';
    withdrawal.admin_note = adminNote || null!;
    withdrawal.transaction_ref = transactionRef || null!;
    await this.withdrawals.save(withdrawal);

    return { success: true };
  }

  async rejectWithdrawal(withdrawalId: string, reason: string) {
    const withdrawal = await this.withdrawals.findOne({ where: { id: withdrawalId } });
    if (!withdrawal) throw new NotFoundException('Retrait introuvable');
    if (withdrawal.status !== 'pending') throw new BadRequestException('Ce retrait est déjà traité');

    withdrawal.status = 'rejected';
    withdrawal.admin_note = reason;
    await this.withdrawals.save(withdrawal);

    return { success: true };
  }

  async getAllTransactions(userId?: string) {
    const where: Record<string, string> = {};
    if (userId) where.user_id = userId;
    return this.transactions.find({
      where,
      order: { created_at: 'DESC' },
      take: 300,
    });
  }

  async getMatchHistory(userId: string) {
    const rows = await this.players.find({
      where: { user_id: userId },
      order: { joined_at: 'DESC' },
      take: 30,
    });

    const tournamentIds = rows.map((row) => row.tournament_id);
    const tourns = tournamentIds.length > 0
      ? await this.tournaments.findBy({ id: In(tournamentIds) })
      : [];
    const byId = new Map(tourns.map((item) => [item.id, item]));

    return rows.map((row) => {
      const tournament = byId.get(row.tournament_id);
      const won = tournament?.winner_id === userId;
      return {
        id: row.id,
        tournament_id: row.tournament_id,
        level: tournament?.level ?? '—',
        mise: Number(tournament?.mise ?? 0),
        prize: Number(tournament?.prize ?? 0),
        status: tournament?.status ?? 'finished',
        score: row.score,
        rank: row.rank,
        result: won ? 'win' : 'loss',
        created_at: row.joined_at,
      };
    });
  }

  async getLeaderboard(limit = 20) {
    const rows = await this.players
      .createQueryBuilder('player')
      .select('player.user_id', 'user_id')
      .addSelect('player.username', 'username')
      .addSelect('SUM(player.score)', 'total_score')
      .addSelect('COUNT(player.id)', 'matches')
      .addSelect('SUM(CASE WHEN tournament.winner_id = player.user_id THEN 1 ELSE 0 END)', 'wins')
      .innerJoin(Tournament, 'tournament', 'tournament.id = player.tournament_id')
      .groupBy('player.user_id')
      .addGroupBy('player.username')
      .orderBy('SUM(player.score)', 'DESC')
      .limit(limit)
      .getRawMany();

    return rows.map((row, index) => ({
      rank: index + 1,
      user_id: row.user_id,
      username: row.username,
      total_score: Number(row.total_score),
      matches: Number(row.matches),
      wins: Number(row.wins),
    }));
  }

  async getAllUsersWithStats() {
    const rows = await this.profiles
      .createQueryBuilder('p')
      .leftJoin(Wallet, 'w', 'w.user_id = p.id')
      .select('p.id', 'id')
      .addSelect('p.username', 'username')
      .addSelect('p.email', 'email')
      .addSelect('p.phone', 'phone')
      .addSelect('p.role', 'role')
      .addSelect('p.created_at', 'created_at')
      .addSelect('COALESCE(w.balance, 0)', 'balance')
      .orderBy('p.created_at', 'DESC')
      .getRawMany();

    return rows.map((r) => ({ ...r, balance: Number(r.balance) }));
  }

  async getUserFinancialSummary(userId: string) {
    const profile = await this.profiles.findOne({ where: { id: userId } });
    if (!profile) throw new NotFoundException('Utilisateur introuvable');

    const wallet = await this.wallets.findOne({ where: { user_id: userId } });

    const [depositStats, withdrawalStats, playerStats] = await Promise.all([
      this.deposits
        .createQueryBuilder('d')
        .select('COALESCE(SUM(d.amount), 0)', 'total')
        .addSelect('COUNT(d.id)', 'count')
        .where('d.user_id = :userId AND d.status = :status', { userId, status: 'approved' })
        .getRawOne(),

      this.withdrawals
        .createQueryBuilder('w')
        .select('COALESCE(SUM(w.amount), 0)', 'total')
        .addSelect('COUNT(w.id)', 'count')
        .where('w.user_id = :userId AND w.status = :status', { userId, status: 'approved' })
        .getRawOne(),

      this.players
        .createQueryBuilder('p')
        .select('COUNT(p.id)', 'matches_played')
        .addSelect('SUM(CASE WHEN t.winner_id = p.user_id THEN 1 ELSE 0 END)', 'wins')
        .addSelect('COALESCE(SUM(t.mise), 0)', 'total_mise')
        .addSelect('COALESCE(SUM(CASE WHEN t.winner_id = p.user_id THEN t.prize ELSE 0 END), 0)', 'total_won')
        .innerJoin(Tournament, 't', 't.id = p.tournament_id')
        .where('p.user_id = :userId', { userId })
        .getRawOne(),
    ]);

    const recentTx = await this.transactions.find({
      where: { user_id: userId },
      order: { created_at: 'DESC' },
      take: 20,
    });

    return {
      profile: {
        id: profile.id,
        username: profile.username,
        email: profile.email,
        phone: profile.phone,
        role: profile.role,
        created_at: profile.created_at,
      },
      balance: Number(wallet?.balance ?? 0),
      deposits: {
        total: Number(depositStats?.total ?? 0),
        count: Number(depositStats?.count ?? 0),
      },
      withdrawals: {
        total: Number(withdrawalStats?.total ?? 0),
        count: Number(withdrawalStats?.count ?? 0),
      },
      tournaments: {
        played: Number(playerStats?.matches_played ?? 0),
        wins: Number(playerStats?.wins ?? 0),
        losses: Number(playerStats?.matches_played ?? 0) - Number(playerStats?.wins ?? 0),
        total_mise: Number(playerStats?.total_mise ?? 0),
        total_won: Number(playerStats?.total_won ?? 0),
      },
      recent_transactions: recentTx,
    };
  }

  async getAdminFinancialStats() {
    const [totalBalance, depositStats, withdrawalStats, pendingDep, pendingWith, userCount, matchCount] = await Promise.all([
      this.wallets
        .createQueryBuilder('w')
        .select('COALESCE(SUM(w.balance), 0)', 'total')
        .getRawOne(),

      this.deposits
        .createQueryBuilder('d')
        .select('COALESCE(SUM(CASE WHEN d.status = \'approved\' THEN d.amount ELSE 0 END), 0)', 'approved_total')
        .addSelect('COUNT(CASE WHEN d.status = \'approved\' THEN 1 END)', 'approved_count')
        .addSelect('COUNT(CASE WHEN d.status = \'pending\' THEN 1 END)', 'pending_count')
        .addSelect('COUNT(CASE WHEN d.status = \'rejected\' THEN 1 END)', 'rejected_count')
        .getRawOne(),

      this.withdrawals
        .createQueryBuilder('w')
        .select('COALESCE(SUM(CASE WHEN w.status = \'approved\' THEN w.amount ELSE 0 END), 0)', 'approved_total')
        .addSelect('COUNT(CASE WHEN w.status = \'approved\' THEN 1 END)', 'approved_count')
        .addSelect('COUNT(CASE WHEN w.status = \'pending\' THEN 1 END)', 'pending_count')
        .addSelect('COUNT(CASE WHEN w.status = \'rejected\' THEN 1 END)', 'rejected_count')
        .getRawOne(),

      this.deposits.count({ where: { status: 'pending' } }),
      this.withdrawals.count({ where: { status: 'pending' } }),
      this.profiles.count(),
      this.players.count(),
    ]);

    return {
      total_balance_in_wallets: Number(totalBalance?.total ?? 0),
      deposits: {
        approved_total: Number(depositStats?.approved_total ?? 0),
        approved_count: Number(depositStats?.approved_count ?? 0),
        pending_count: Number(pendingDep),
        rejected_count: Number(depositStats?.rejected_count ?? 0),
      },
      withdrawals: {
        approved_total: Number(withdrawalStats?.approved_total ?? 0),
        approved_count: Number(withdrawalStats?.approved_count ?? 0),
        pending_count: Number(pendingWith),
        rejected_count: Number(withdrawalStats?.rejected_count ?? 0),
      },
      user_count: userCount,
      total_matches_played: matchCount,
    };
  }

  ensureAdmin(role?: string) {
    if (!role || !ADMIN_ROLES.has(role)) throw new ForbiddenException('Accès admin requis');
  }

  private async recordTransaction(
    userId: string,
    direction: 'credit' | 'debit',
    amount: number,
    balanceAfter: number,
    options: WalletMoveOptions,
  ) {
    await this.transactions.save(this.transactions.create({
      user_id: userId,
      type: options.type,
      direction,
      amount,
      balance_after: balanceAfter,
      reference: options.reference ?? null!,
      description: options.description ?? null!,
      metadata: options.metadata ?? null,
    }));
  }
}
