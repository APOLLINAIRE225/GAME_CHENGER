import { Body, Controller, Get, Post, Query, Request, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateRouteMagicResultDto } from './dto/create-route-magic-result.dto';
import { RouteMagicService } from './route-magic.service';

@Controller('games/route-magic')
export class RouteMagicController {
  constructor(private readonly routeMagicService: RouteMagicService) {}

  @Post('results')
  @UseGuards(JwtAuthGuard)
  saveResult(@Request() req: any, @Body() dto: CreateRouteMagicResultDto) {
    return this.routeMagicService.saveResult(req.user.id, dto);
  }

  @Get('leaderboard')
  leaderboard(@Query('limit') limit?: string) {
    return this.routeMagicService.getLeaderboard(limit ? Number(limit) : 20);
  }
}
