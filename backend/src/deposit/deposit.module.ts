import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Deposit } from '../entities/deposit.entity';
import { Profile } from '../entities/profile.entity';
import { DepositService } from './deposit.service';
import { DepositController } from './deposit.controller';
import { WalletModule } from '../wallet/wallet.module';

@Module({
  imports: [TypeOrmModule.forFeature([Deposit, Profile]), WalletModule],
  providers: [DepositService],
  controllers: [DepositController],
})
export class DepositModule {}

