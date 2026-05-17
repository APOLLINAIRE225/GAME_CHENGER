import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Tournament } from '../entities/tournament.entity';
import { TournamentPlayer } from '../entities/tournament-player.entity';
import { WalletModule } from '../wallet/wallet.module';
import { AuthModule } from '../auth/auth.module';
import { TournamentService } from './tournament.service';
import { TournamentController } from './tournament.controller';
import { TournamentGateway } from './tournament.gateway';

@Module({
  imports: [
    TypeOrmModule.forFeature([Tournament, TournamentPlayer]),
    WalletModule,
    AuthModule,
  ],
  providers:   [TournamentService, TournamentGateway],
  controllers: [TournamentController],
})
export class TournamentModule {}
