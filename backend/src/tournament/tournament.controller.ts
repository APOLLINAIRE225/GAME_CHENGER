import { Controller, Get, Param, Request, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TournamentService, LEVEL_CONFIG } from './tournament.service';

@Controller('tournament')
@UseGuards(JwtAuthGuard)
export class TournamentController {
  constructor(private tournamentService: TournamentService) {}

  @Get('levels')
  levels() {
    return Object.entries(LEVEL_CONFIG).map(([key, v]) => ({
      level: key, ...v,
    }));
  }

  @Get('active')
  active() {
    return this.tournamentService.getActiveTournaments();
  }

  @Get('current')
  current(@Request() req: any) {
    return this.tournamentService.getCurrentTournamentForUser(req.user.id);
  }

  @Get(':id/players')
  players(@Param('id') id: string) {
    return this.tournamentService.getTournamentPlayers(id);
  }
}
