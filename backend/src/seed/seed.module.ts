import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Profile } from '../entities/profile.entity';
import { Wallet } from '../entities/wallet.entity';
import { SeedService } from './seed.service';

@Module({
  imports: [TypeOrmModule.forFeature([Profile, Wallet])],
  providers: [SeedService],
})
export class SeedModule {}
