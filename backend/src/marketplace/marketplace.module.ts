import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MarketplaceController } from './marketplace.controller';
import { MarketplaceWebhookController } from './marketplace-webhook.controller';
import { MarketplaceService } from './marketplace.service';
import { MarketplaceGateway } from './marketplace.gateway';
import { WalletModule } from '../wallet/wallet.module';
import { MarketplaceReward } from '../entities/marketplace-reward.entity';
import { MarketplaceOrder } from '../entities/marketplace-order.entity';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [ConfigModule, AuthModule, WalletModule, TypeOrmModule.forFeature([MarketplaceReward, MarketplaceOrder])],
  controllers: [MarketplaceController, MarketplaceWebhookController],
  providers: [MarketplaceService, MarketplaceGateway],
  exports: [MarketplaceService],
})
export class MarketplaceModule {}
