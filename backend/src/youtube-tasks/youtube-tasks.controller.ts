import { Body, Controller, Get, Param, Patch, Post, Request, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateYouTubeTaskDto } from './dto/create-youtube-task.dto';
import { OpenYouTubeTaskDto } from './dto/open-youtube-task.dto';
import { RevokeYouTubeTaskClaimDto } from './dto/revoke-youtube-task-claim.dto';
import { UpdateYouTubeTaskDto } from './dto/update-youtube-task.dto';
import { VerifyYouTubeTaskDto } from './dto/verify-youtube-task.dto';
import { YouTubeTaskHeartbeatDto } from './dto/youtube-task-heartbeat.dto';
import { YouTubeTasksService } from './youtube-tasks.service';

@Controller('youtube-tasks')
@UseGuards(JwtAuthGuard)
export class YouTubeTasksController {
  constructor(private readonly youtubeTasksService: YouTubeTasksService) {}

  @Get()
  list(@Request() req: any) {
    return this.youtubeTasksService.listActiveTasks(req.user.id);
  }

  @Get('admin/list')
  adminList(@Request() req: any) {
    return this.youtubeTasksService.listAdminTasks(req.user.role);
  }

  @Post('admin')
  adminCreate(@Body() dto: CreateYouTubeTaskDto, @Request() req: any) {
    return this.youtubeTasksService.createTask(dto, req.user.role);
  }

  @Patch('admin/:id')
  adminUpdate(@Param('id') id: string, @Body() dto: UpdateYouTubeTaskDto, @Request() req: any) {
    return this.youtubeTasksService.updateTask(id, dto, req.user.role);
  }

  @Get('admin/:id/claims')
  adminClaims(@Param('id') id: string, @Request() req: any) {
    return this.youtubeTasksService.getAdminTaskAudit(id, req.user.role);
  }

  @Post('admin/:id/claims/:claimId/revoke')
  adminRevokeClaim(
    @Param('id') id: string,
    @Param('claimId') claimId: string,
    @Body() dto: RevokeYouTubeTaskClaimDto,
    @Request() req: any,
  ) {
    return this.youtubeTasksService.revokeClaim(id, claimId, dto, req.user.role);
  }

  @Get(':id')
  getOne(@Param('id') id: string, @Request() req: any) {
    return this.youtubeTasksService.getTaskForUser(id, req.user.id);
  }

  @Post(':id/open')
  open(@Param('id') id: string, @Body() dto: OpenYouTubeTaskDto, @Request() req: any) {
    return this.youtubeTasksService.markOpened(id, req.user, dto, req);
  }

  @Post(':id/heartbeat')
  heartbeat(@Param('id') id: string, @Body() dto: YouTubeTaskHeartbeatDto, @Request() req: any) {
    return this.youtubeTasksService.recordHeartbeat(id, dto, req.user, req);
  }

  @Post(':id/verify')
  verify(@Param('id') id: string, @Body() dto: VerifyYouTubeTaskDto, @Request() req: any) {
    return this.youtubeTasksService.verifyTask(id, dto, req.user, req);
  }
}
