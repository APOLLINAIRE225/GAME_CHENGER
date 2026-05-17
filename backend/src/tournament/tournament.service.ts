import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Tournament } from '../entities/tournament.entity';
import { TournamentPlayer } from '../entities/tournament-player.entity';
import { WalletService } from '../wallet/wallet.service';

export const LEVEL_CONFIG: Record<string, { mise: number; prize: number; maxPlayers: number }> = {
  V1: { mise: 500,   prize: 2500,  maxPlayers: 6 },
  V2: { mise: 2000,  prize: 10000, maxPlayers: 6 },
  V3: { mise: 5000,  prize: 25000, maxPlayers: 6 },
  V4: { mise: 10000, prize: 60000, maxPlayers: 7 },
};

@Injectable()
export class TournamentService {
  constructor(
    @InjectRepository(Tournament)       private tournaments: Repository<Tournament>,
    @InjectRepository(TournamentPlayer) private players:     Repository<TournamentPlayer>,
    private wallet: WalletService,
  ) {}

  /** Rejoindre ou créer un tournoi en attente pour ce niveau */
  async joinOrCreate(userId: string, username: string, level: string) {
    const config = LEVEL_CONFIG[level];
    if (!config) throw new Error('Niveau invalide');

    // Débiter le wallet
    await this.wallet.debit(userId, config.mise, {
      type: 'tournament_entry',
      description: `Entrée tournoi ${level}`,
      metadata: { level, prize: config.prize },
    });

    // Chercher un tournoi en attente non plein
    let tournament = await this.tournaments.findOne({
      where: { level, status: 'waiting' },
      order: { created_at: 'ASC' },
    });

    if (!tournament) {
      tournament = await this.tournaments.save(
        this.tournaments.create({ level, mise: config.mise, prize: config.prize, player_count: 0 })
      );
    }

    const player = await this.players.save(
      this.players.create({ tournament_id: tournament.id, user_id: userId, username })
    );

    tournament.player_count += 1;
    await this.tournaments.save(tournament);

    return { tournament, player };
  }

  async markPlaying(tournamentId: string) {
    await this.tournaments.update(tournamentId, { status: 'playing' });
  }

  async markFinished(tournamentId: string, winnerId: string, scores: Record<string, number>) {
    await this.tournaments.update(tournamentId, { status: 'finished', winner_id: winnerId });

    const ranked = Object.entries(scores)
      .sort(([, a], [, b]) => b - a)
      .map(([userId, score], i) => ({ userId, score, rank: i + 1 }));

    for (const { userId, score, rank } of ranked) {
      await this.players.update({ tournament_id: tournamentId, user_id: userId }, { score, rank });
    }
  }

  async creditWinner(winnerId: string, prize: number) {
    await this.wallet.credit(winnerId, prize, {
      type: 'tournament_prize',
      description: 'Gain tournoi',
      metadata: { prize },
    });
  }

  async getActiveTournaments() {
    return this.tournaments.find({ where: [{ status: 'waiting' }, { status: 'playing' }] });
  }

  async getTournamentPlayers(tournamentId: string) {
    return this.players.find({ where: { tournament_id: tournamentId }, order: { rank: 'ASC' } });
  }

  async getCurrentTournamentForUser(userId: string) {
    const player = await this.players.findOne({ where: { user_id: userId }, order: { joined_at: 'DESC' } });
    if (!player) return null;

    const tournament = await this.tournaments.findOne({ where: { id: player.tournament_id } });
    if (!tournament || tournament.status === 'finished') return null;

    return {
      tournamentId: tournament.id,
      level: tournament.level,
      status: tournament.status,
      prize: Number(tournament.prize),
      mise: Number(tournament.mise),
    };
  }
}
