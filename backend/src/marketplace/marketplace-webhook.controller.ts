import { Body, Controller, Headers, Post, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MarketplaceService } from './marketplace.service';

@Controller('marketplace/webhooks')
export class MarketplaceWebhookController {
  constructor(
    private readonly config: ConfigService,
    private readonly marketplaceService: MarketplaceService,
  ) {}

  @Post('heartbeat/order-status')
  async heartbeatOrderStatus(
    @Headers('x-heartbeat-webhook-secret') secret: string | undefined,
    @Body()
    body: {
      external_customer_id?: string;
      store_slug?: string;
      order_id?: string;
      order_number?: string;
      status?: 'pending' | 'confirmed' | 'rejected' | 'delivered';
      currency?: string;
      total?: number;
      staff_notes?: string | null;
      updated_at?: string;
    },
  ) {
    const expected = this.config.get<string>('HEARTBEAT_WEBHOOK_SECRET')?.trim();
    if (expected && secret !== expected) {
      throw new UnauthorizedException('Signature webhook invalide.');
    }

    await this.marketplaceService.handleHeartbeatOrderStatusWebhook(body);
    return { received: true };
  }
}
