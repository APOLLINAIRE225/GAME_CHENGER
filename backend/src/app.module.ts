import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Profile } from './entities/profile.entity';
import { Wallet } from './entities/wallet.entity';
import { Deposit } from './entities/deposit.entity';
import { Tournament } from './entities/tournament.entity';
import { TournamentPlayer } from './entities/tournament-player.entity';
import { WalletTransaction } from './entities/wallet-transaction.entity';
import { Withdrawal } from './entities/withdrawal.entity';
import { RouteMagicResult } from './entities/route-magic-result.entity';
import { SpinWheelState } from './entities/spin-wheel-state.entity';
import { SpinWheelHistory } from './entities/spin-wheel-history.entity';
import { MarketplaceReward } from './entities/marketplace-reward.entity';
import { MarketplaceOrder } from './entities/marketplace-order.entity';
import { YouTubeTask } from './entities/youtube-task.entity';
import { YouTubeTaskClaim } from './entities/youtube-task-claim.entity';
import { AuthModule } from './auth/auth.module';
import { WalletModule } from './wallet/wallet.module';
import { DepositModule } from './deposit/deposit.module';
import { TournamentModule } from './tournament/tournament.module';
import { SeedModule } from './seed/seed.module';
import { RouteMagicModule } from './route-magic/route-magic.module';
import { SpinWheelModule } from './spin-wheel/spin-wheel.module';
import { MarketplaceModule } from './marketplace/marketplace.module';
import { YouTubeTasksModule } from './youtube-tasks/youtube-tasks.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),

    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject:  [ConfigService],
      useFactory: (config: ConfigService) => ({
        type:        'postgres',
        host:        config.get('DB_HOST', 'localhost'),
        port:        config.get<number>('DB_PORT', 5432),
        username:    config.get('DB_USER', 'game_changer'),
        password:    config.get('DB_PASS', 'gc_local_2026'),
        database:    config.get('DB_NAME', 'game_changer'),
        entities:    [Profile, Wallet, Deposit, Tournament, TournamentPlayer, WalletTransaction, Withdrawal, RouteMagicResult, SpinWheelState, SpinWheelHistory, MarketplaceReward, MarketplaceOrder, YouTubeTask, YouTubeTaskClaim],
        synchronize: config.get('NODE_ENV') !== 'production',
        logging:     false,
      }),
    }),

    AuthModule,
    WalletModule,
    DepositModule,
    TournamentModule,
    SeedModule,
    RouteMagicModule,
    SpinWheelModule,
    MarketplaceModule,
    YouTubeTasksModule,
  ],
})
export class AppModule {}
