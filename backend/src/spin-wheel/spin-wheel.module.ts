import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SpinWheelController } from './spin-wheel.controller';
import { SpinWheelService } from './spin-wheel.service';
import { SpinWheelState } from '../entities/spin-wheel-state.entity';
import { SpinWheelHistory } from '../entities/spin-wheel-history.entity';
import { Wallet } from '../entities/wallet.entity';
import { WalletTransaction } from '../entities/wallet-transaction.entity';
import { Profile } from '../entities/profile.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      SpinWheelState,
      SpinWheelHistory,
      Wallet,
      WalletTransaction,
      Profile,
    ]),
  ],
  controllers: [SpinWheelController],
  providers: [SpinWheelService],
})
export class SpinWheelModule {}
