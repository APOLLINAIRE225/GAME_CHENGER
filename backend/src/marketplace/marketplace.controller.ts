import { Body, Controller, Get, Param, Post, Request, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { MarketplaceService } from './marketplace.service';
import { CreateMarketplaceOrderDto } from './dto/create-marketplace-order.dto';

@Controller('marketplace')
@UseGuards(JwtAuthGuard)
export class MarketplaceController {
  constructor(private readonly marketplaceService: MarketplaceService) {}

  @Get('snapshot')
  snapshot() {
    return this.marketplaceService.getSnapshot();
  }

  @Get('stores/:slug')
  store(@Param('slug') slug: string) {
    return this.marketplaceService.getStore(slug);
  }

  @Get('loyalty-status')
  loyaltyStatus(@Request() req: any) {
    return this.marketplaceService.getLoyaltyStatus(req.user);
  }

  @Get('my-orders')
  myOrders(@Request() req: any) {
    return this.marketplaceService.getMyOrders(req.user);
  }

  @Post('stores/:slug/orders')
  createOrder(
    @Request() req: any,
    @Param('slug') slug: string,
    @Body() dto: CreateMarketplaceOrderDto,
  ) {
    return this.marketplaceService.createOrder(slug, dto, req.user);
  }
}
