import { Body, Controller, Get, Headers, Param, Patch, Post, Query, Request, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { DepositService } from './deposit.service';
import { CreateDepositDto } from './dto/create-deposit.dto';
import { SubmitManualDepositDto } from './dto/submit-manual-deposit.dto';

@Controller('deposit')
export class DepositController {
  constructor(private depositService: DepositService) {}

  @Get('admin-numbers')
  adminNumbers() {
    return this.depositService.getAdminNumbers();
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  create(@Request() req: any, @Body() dto: CreateDepositDto) {
    return this.depositService.createDeposit(req.user.id, dto);
  }

  @Get('history')
  @UseGuards(JwtAuthGuard)
  history(@Request() req: any) {
    return this.depositService.getUserDeposits(req.user.id);
  }

  @Get('my')
  @UseGuards(JwtAuthGuard)
  myDeposits(@Request() req: any, @Query('status') status?: string) {
    return this.depositService.getMyDeposits(req.user.id, status);
  }

  @Post(':id/submit-manual')
  @UseGuards(JwtAuthGuard)
  submitManual(@Request() req: any, @Param('id') id: string, @Body() dto: SubmitManualDepositDto) {
    return this.depositService.submitManualDeposit(req.user.id, id, dto);
  }

  @Post(':id/cancel')
  @UseGuards(JwtAuthGuard)
  cancel(@Request() req: any, @Param('id') id: string) {
    return this.depositService.cancelDeposit(req.user.id, id);
  }

  @Get('cinetpay/notify')
  cinetPayNotifyPing() {
    return { ok: true };
  }

  @Post('cinetpay/verify/:transactionId')
  @UseGuards(JwtAuthGuard)
  async cinetPayVerify(@Request() req: any, @Param('transactionId') transactionId: string) {
    await this.depositService.handleCinetPayNotification(transactionId);
    const deposits = await this.depositService.getUserDeposits(req.user.id);
    const deposit = deposits.find((d) => d.cinetpay_transaction_id === transactionId);
    return { status: deposit?.status ?? 'unknown' };
  }

  @Post('cinetpay/notify')
  cinetPayNotify(
    @Body() body: Record<string, string>,
    @Query() query: Record<string, string>,
    @Headers('x-token') xToken?: string,
  ) {
    this.depositService.verifyWebhookSignature(body, xToken);
    const transactionId = body?.cpm_trans_id ?? body?.transaction_id ?? query?.cpm_trans_id ?? query?.transaction_id;
    return this.depositService.handleCinetPayNotification(transactionId);
  }

  @Get('admin/pending')
  @UseGuards(JwtAuthGuard)
  pending(@Request() req: any) {
    this.depositService.ensureAdmin(req.user.role);
    return this.depositService.getPendingDeposits();
  }

  @Patch('admin/:id/approve')
  @UseGuards(JwtAuthGuard)
  approve(@Request() req: any, @Param('id') id: string, @Body('note') note: string) {
    this.depositService.ensureAdmin(req.user.role);
    return this.depositService.approveDeposit(id, req.user.id, note);
  }

  @Patch('admin/:id/reject')
  @UseGuards(JwtAuthGuard)
  reject(@Request() req: any, @Param('id') id: string, @Body('reason') reason: string) {
    this.depositService.ensureAdmin(req.user.role);
    return this.depositService.rejectDeposit(id, reason);
  }

  @Get('admin/history')
  @UseGuards(JwtAuthGuard)
  allDeposits(@Request() req: any, @Query('status') status?: string) {
    this.depositService.ensureAdmin(req.user.role);
    return this.depositService.getAllDeposits(status);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  getOne(@Request() req: any, @Param('id') id: string) {
    return this.depositService.getDepositById(req.user.id, req.user.role, id);
  }
}
