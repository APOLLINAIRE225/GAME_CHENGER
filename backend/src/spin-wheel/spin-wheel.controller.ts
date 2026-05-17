import { Body, Controller, Get, Post, Query, Request, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { SpinWheelService } from './spin-wheel.service';

@Controller('spin-wheel')
@UseGuards(JwtAuthGuard)
export class SpinWheelController {
  constructor(private readonly spinWheelService: SpinWheelService) {}

  @Get('status')
  status(@Request() req: any) {
    return this.spinWheelService.getStatus(req.user.id);
  }

  @Post('spin')
  spin(@Request() req: any) {
    return this.spinWheelService.spin(req.user.id);
  }

  @Get('history')
  history(@Request() req: any, @Query('limit') limit?: string) {
    return this.spinWheelService.getHistory(req.user.id, limit ? Number(limit) : 20);
  }

  @Get('leaderboard')
  leaderboard(@Query('limit') limit?: string) {
    return this.spinWheelService.getLeaderboard(limit ? Number(limit) : 20);
  }

  @Post('purchase-spins')
  purchaseSpins(@Request() req: any, @Body('packKey') packKey?: string) {
    return this.spinWheelService.purchaseSpins(req.user.id, packKey ?? '');
  }
}
