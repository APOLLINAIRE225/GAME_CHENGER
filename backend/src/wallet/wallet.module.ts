import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Wallet } from '../entities/wallet.entity';
import { WalletTransaction } from '../entities/wallet-transaction.entity';
import { Withdrawal } from '../entities/withdrawal.entity';
import { Tournament } from '../entities/tournament.entity';
import { TournamentPlayer } from '../entities/tournament-player.entity';
import { Profile } from '../entities/profile.entity';
import { Deposit } from '../entities/deposit.entity';
import { WalletService } from './wallet.service';
import { WalletController } from './wallet.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Wallet, WalletTransaction, Withdrawal, Tournament, TournamentPlayer, Profile, Deposit])],
  providers: [WalletService],
  controllers: [WalletController],
  exports: [WalletService],
})
export class WalletModule {}
