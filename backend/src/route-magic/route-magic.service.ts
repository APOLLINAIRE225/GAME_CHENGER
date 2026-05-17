import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RouteMagicResult } from '../entities/route-magic-result.entity';
import { CreateRouteMagicResultDto } from './dto/create-route-magic-result.dto';

@Injectable()
export class RouteMagicService {
  constructor(
    @InjectRepository(RouteMagicResult)
    private readonly results: Repository<RouteMagicResult>,
  ) {}

  async saveResult(userId: string, dto: CreateRouteMagicResultDto) {
    const result = this.results.create({
      user_id: userId,
      game: dto.game,
      score: Math.round(dto.score),
      time: Number(dto.time.toFixed(2)),
      level: dto.level,
      won: dto.won,
    });

    await this.results.save(result);
    return { success: true, result };
  }

  async getLeaderboard(limit = 20) {
    const rows = await this.results
      .createQueryBuilder('r')
      .innerJoin('r.profile', 'p')
      .select('r.user_id', 'user_id')
      .addSelect('p.username', 'username')
      .addSelect('MAX(r.score)', 'best_score')
      .addSelect('MIN(CASE WHEN r.won = true THEN r.time ELSE NULL END)', 'best_time')
      .addSelect('MAX(r.level)', 'best_level')
      .addSelect('SUM(CASE WHEN r.won = true THEN 1 ELSE 0 END)', 'wins')
      .groupBy('r.user_id')
      .addGroupBy('p.username')
      .orderBy('MAX(r.score)', 'DESC')
      .addOrderBy('MIN(CASE WHEN r.won = true THEN r.time ELSE NULL END)', 'ASC', 'NULLS LAST')
      .limit(limit)
      .getRawMany();

    return rows.map((row, index) => ({
      rank: index + 1,
      user_id: row.user_id,
      username: row.username,
      best_score: Number(row.best_score ?? 0),
      best_time: row.best_time == null ? null : Number(row.best_time),
      best_level: Number(row.best_level ?? 1),
      wins: Number(row.wins ?? 0),
    }));
  }
}
