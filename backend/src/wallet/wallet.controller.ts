import { Body, Controller, Get, Param, Patch, Post, Query, Request, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { WalletService } from './wallet.service';
import { CreateWithdrawalDto } from './dto/create-withdrawal.dto';

@Controller('wallet')
@UseGuards(JwtAuthGuard)
export class WalletController {
  constructor(private walletService: WalletService) {}

  @Get('balance')
  balance(@Request() req: any) {
    return this.walletService.getBalance(req.user.id);
  }

  @Get('transactions')
  transactions(@Request() req: any) {
    return this.walletService.getTransactions(req.user.id);
  }

  @Get('withdrawals')
  withdrawals(@Request() req: any) {
    return this.walletService.getUserWithdrawals(req.user.id);
  }

  @Get('withdrawals/:id')
  withdrawalById(@Request() req: any, @Param('id') id: string) {
    return this.walletService.getWithdrawalById(req.user.id, req.user.role, id);
  }

  @Post('withdraw')
  createWithdrawal(@Request() req: any, @Body() dto: CreateWithdrawalDto) {
    return this.walletService.createWithdrawal(req.user.id, dto);
  }

  @Post('withdrawals/:id/cancel')
  cancelWithdrawal(@Request() req: any, @Param('id') id: string) {
    return this.walletService.cancelWithdrawal(req.user.id, id);
  }

  @Get('admin/stats')
  adminStats(@Request() req: any) {
    this.walletService.ensureAdmin(req.user.role);
    return this.walletService.getAdminFinancialStats();
  }

  @Get('admin/users')
  adminUsers(@Request() req: any) {
    this.walletService.ensureAdmin(req.user.role);
    return this.walletService.getAllUsersWithStats();
  }

  @Get('admin/users/:id/summary')
  adminUserSummary(@Request() req: any, @Param('id') id: string) {
    this.walletService.ensureAdmin(req.user.role);
    return this.walletService.getUserFinancialSummary(id);
  }

  @Get('admin/transactions')
  adminTransactions(@Request() req: any, @Query('user_id') userId?: string) {
    this.walletService.ensureAdmin(req.user.role);
    return this.walletService.getAllTransactions(userId);
  }

  @Get('admin/withdrawals/pending')
  pendingWithdrawals(@Request() req: any) {
    this.walletService.ensureAdmin(req.user.role);
    return this.walletService.getPendingWithdrawals();
  }

  @Get('admin/withdrawals/history')
  withdrawalsHistory(@Request() req: any, @Query('status') status?: string) {
    this.walletService.ensureAdmin(req.user.role);
    return this.walletService.getAllWithdrawals(status);
  }

  @Patch('admin/withdrawals/:id/approve')
  approveWithdrawal(@Request() req: any, @Param('id') id: string, @Body() body: any) {
    this.walletService.ensureAdmin(req.user.role);
    return this.walletService.approveWithdrawal(id, body.note, body.transaction_ref);
  }

  @Patch('admin/withdrawals/:id/reject')
  rejectWithdrawal(@Request() req: any, @Param('id') id: string, @Body() body: any) {
    this.walletService.ensureAdmin(req.user.role);
    return this.walletService.rejectWithdrawal(id, body.reason);
  }

  @Get('matches')
  matches(@Request() req: any) {
    return this.walletService.getMatchHistory(req.user.id);
  }

  @Get('leaderboard')
  leaderboard(@Query('limit') limit?: string) {
    return this.walletService.getLeaderboard(limit ? Number(limit) : 20);
  }
}
