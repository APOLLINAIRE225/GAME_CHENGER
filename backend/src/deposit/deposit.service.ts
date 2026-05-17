import { Injectable, BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { randomUUID, createHmac, timingSafeEqual } from 'crypto';
import { Deposit } from '../entities/deposit.entity';
import { Profile } from '../entities/profile.entity';
import { WalletService } from '../wallet/wallet.service';

const ADMIN_ROLES = new Set(['admin', 'super_admin', 'staff']);
import { CreateDepositDto, DepositMethod, DepositProvider } from './dto/create-deposit.dto';
import { SubmitManualDepositDto } from './dto/submit-manual-deposit.dto';

const CINETPAY_BASE = 'https://api.cinetpay.net';
const MANUAL_DEPOSIT_EXPIRY_MINUTES = 30;

type CinetPayInitResponse = {
  code?: string | number;
  status?: string;
  message?: string;
  description?: string;
  payment_token?: string;
  payment_url?: string;
  merchant_transaction_id?: string;
  transaction_id?: string;
  details?: { code?: number; status?: string; message?: string; errors?: Record<string, string[]>; must_be_redirected?: boolean };
};

type CinetPayCheckResponse = {
  code?: number | string;
  status?: string;
  merchant_transaction_id?: string;
  transaction_id?: string;
  payment_method?: string;
  payment_date?: string;
  message?: string;
  user?: unknown;
};

type CinetPayTokenResponse = {
  data?: { token?: string; expires_in?: number };
  access_token?: string;
  token_type?: string;
  expires_in?: number;
  status?: string;
  description?: string;
  code?: number | string;
};

@Injectable()
export class DepositService {
  private cachedToken: { value: string; expiresAt: number } | null = null;

  constructor(
    @InjectRepository(Deposit) private deposits: Repository<Deposit>,
    @InjectRepository(Profile) private profiles: Repository<Profile>,
    private wallet: WalletService,
    private config: ConfigService,
  ) {}

  getAdminNumbers() {
    return {
      mtn:    this.config.get<string>('ADMIN_MTN_NUMBER'),
      moov:   this.config.get<string>('ADMIN_MOOV_NUMBER'),
      orange: this.config.get<string>('ADMIN_ORANGE_NUMBER'),
    };
  }

  async createDeposit(userId: string, dto: CreateDepositDto) {
    const provider = dto.provider
      ?? (dto.method === DepositMethod.CINETPAY ? DepositProvider.CINETPAY : DepositProvider.MANUAL);

    if (provider === DepositProvider.CINETPAY && this.isCinetPayEnabled()) {
      return this.createCinetPayDeposit(userId, dto);
    }

    return this.createManualDeposit(userId, dto);
  }

  async getPendingDeposits() {
    const items = await this.deposits.find({
      where:    [{ status: 'pending_verification' }, { status: 'pending' }],
      relations: ['profile'],
      order:    { created_at: 'DESC' },
    });
    return items.filter((deposit) => (deposit.provider ?? (deposit.method === 'cinetpay' ? 'cinetpay' : 'manual')) !== 'cinetpay');
  }

  async approveDeposit(depositId: string, adminUserId?: string, adminNote = '') {
    const deposit = await this.deposits.findOne({ where: { id: depositId } });
    if (!deposit) throw new NotFoundException('Dépôt introuvable');
    if (deposit.status === 'approved') return { success: true, deposit };
    if (!['pending', 'pending_verification'].includes(deposit.status)) {
      throw new BadRequestException('Ce dépôt est déjà traité');
    }
    const provider = deposit.provider ?? (deposit.method === 'cinetpay' ? 'cinetpay' : 'manual');
    if (provider === 'cinetpay') {
      throw new BadRequestException('Les dépôts CinetPay doivent etre confirmes par notification');
    }

    deposit.status = 'approved';
    deposit.admin_note = adminNote;
    deposit.approved_by = adminUserId ?? null!;
    deposit.approved_at = new Date();
    deposit.rejection_reason = null!;
    await this.deposits.save(deposit);
    await this.wallet.credit(deposit.user_id, Number(deposit.amount), {
      type: 'deposit_approved',
      reference: deposit.id,
      description: `Dépôt ${deposit.method.toUpperCase()} approuvé`,
      metadata: {
        provider,
        channel: deposit.channel ?? null,
        tier: deposit.tier ?? null,
        reference: deposit.reference ?? null,
        transaction_ref: deposit.transaction_ref ?? null,
        transaction_code: deposit.transaction_code ?? null,
      },
    });

    return { success: true };
  }

  async rejectDeposit(depositId: string, reason: string) {
    const deposit = await this.deposits.findOne({ where: { id: depositId } });
    if (!deposit) throw new NotFoundException('Dépôt introuvable');
    if (!['pending', 'pending_verification', 'initiated'].includes(deposit.status)) {
      throw new BadRequestException('Ce dépôt est déjà traité');
    }

    deposit.status = 'rejected';
    deposit.admin_note = reason;
    deposit.rejection_reason = reason;
    deposit.rejected_at = new Date();
    await this.deposits.save(deposit);

    return { success: true };
  }

  async getUserDeposits(userId: string) {
    return this.deposits.find({
      where:  { user_id: userId },
      order:  { created_at: 'DESC' },
      select: ['id', 'amount', 'provider', 'reference', 'method', 'channel', 'currency', 'transaction_ref', 'transaction_code', 'payer_phone', 'recipient_phone', 'recipient_name', 'tier', 'status', 'expires_at', 'submitted_at', 'approved_at', 'rejected_at', 'created_at', 'cinetpay_transaction_id', 'cinetpay_status', 'cinetpay_payment_method'],
    });
  }

  async getMyDeposits(userId: string, status?: string) {
    const where: Record<string, string> = { user_id: userId };
    if (status && status !== 'all') where.status = status;
    return this.deposits.find({
      where,
      order: { created_at: 'DESC' },
      take: 100,
    });
  }

  async getDepositById(userId: string, role: string | undefined, depositId: string) {
    const deposit = await this.deposits.findOne({
      where: { id: depositId },
      relations: ['profile'],
    });
    if (!deposit) throw new NotFoundException('Dépôt introuvable');
    if (role !== 'admin' && deposit.user_id !== userId) {
      throw new ForbiddenException('Accès refusé à ce dépôt');
    }
    return deposit;
  }

  async submitManualDeposit(userId: string, depositId: string, dto: SubmitManualDepositDto) {
    const deposit = await this.deposits.findOne({ where: { id: depositId, user_id: userId } });
    if (!deposit) throw new NotFoundException('Dépôt introuvable');
    if (deposit.provider !== 'manual') {
      throw new BadRequestException('Seuls les dépôts manuels peuvent être soumis ici');
    }
    if (deposit.status === 'approved') {
      throw new BadRequestException('Ce dépôt est déjà approuvé');
    }
    if (['cancelled', 'expired', 'rejected'].includes(deposit.status)) {
      throw new BadRequestException('Ce dépôt ne peut plus être soumis');
    }
    if (deposit.expires_at && deposit.expires_at.getTime() < Date.now()) {
      deposit.status = 'expired';
      await this.deposits.save(deposit);
      throw new BadRequestException('Cette demande de dépôt a expiré');
    }

    deposit.payer_phone = dto.payer_phone?.trim() || deposit.payer_phone ?? null!;
    deposit.transaction_code = dto.transaction_code?.trim() || deposit.transaction_code ?? null!;
    deposit.submitted_at = new Date();
    deposit.status = 'pending_verification';
    deposit.transaction_ref = deposit.transaction_ref ?? dto.transaction_code?.trim() ?? deposit.reference;
    await this.deposits.save(deposit);

    return {
      message: 'Paiement signalé — vérification en cours',
      deposit,
    };
  }

  async cancelDeposit(userId: string, depositId: string) {
    const deposit = await this.deposits.findOne({ where: { id: depositId, user_id: userId } });
    if (!deposit) throw new NotFoundException('Dépôt introuvable');
    if (deposit.status !== 'initiated') {
      throw new BadRequestException("Seuls les dépôts non soumis peuvent être annulés");
    }

    deposit.status = 'cancelled';
    deposit.cancelled_at = new Date();
    await this.deposits.save(deposit);
    return { success: true };
  }

  verifyWebhookSignature(body: Record<string, string>, receivedToken: string | undefined): boolean {
    const secretKey = this.config.get<string>('CINETPAY_SECRET_KEY');
    if (!secretKey || !receivedToken) return true; // validation désactivée si clé non configurée

    const data = [
      body.cpm_site_id, body.cpm_trans_id, body.cpm_trans_date, body.cpm_amount,
      body.cpm_currency, body.signature, body.payment_method, body.cel_phone_num,
      body.cpm_phone_prefixe, body.cpm_language, body.cpm_version, body.cpm_payment_config,
      body.cpm_page_action, body.cpm_custom, body.cpm_designation, body.cpm_error_message,
    ].join('');

    const expected = createHmac('sha256', secretKey).update(data).digest('hex');
    try {
      return timingSafeEqual(Buffer.from(expected), Buffer.from(receivedToken));
    } catch {
      return false;
    }
  }

  async handleCinetPayNotification(transactionId: string) {
    if (!transactionId) return { ok: true };

    const deposit = await this.deposits.findOne({ where: { cinetpay_transaction_id: transactionId } });
    if (!deposit) return { ok: true };
    if (deposit.status === 'approved') return { ok: true };

    const check = await this.checkCinetPayTransaction(transactionId);

    deposit.cinetpay_status = check.status ?? null!;
    deposit.cinetpay_payment_method = check.payment_method ?? null!;

    if (check.code === 100 && check.status === 'SUCCESS') {
      deposit.status = 'approved';
      deposit.transaction_ref = check.transaction_id ?? transactionId;
      deposit.admin_note = check.payment_date ? `CinetPay valide le ${check.payment_date}` : 'CinetPay valide';
      await this.deposits.save(deposit);

      await this.wallet.credit(deposit.user_id, Number(deposit.amount), {
        type: 'deposit_cinetpay',
        reference: deposit.id,
        description: 'Depot CinetPay approuve',
        metadata: {
          tier: deposit.tier ?? null,
          cinetpay_transaction_id: transactionId,
          payment_method: check.payment_method ?? null,
        },
      });

      return { ok: true };
    }

    if (check.status === 'FAILED' || check.status === 'REFUSED') {
      deposit.status = 'rejected';
      deposit.admin_note = check.message ?? 'Paiement CinetPay refuse';
    }

    await this.deposits.save(deposit);
    return { ok: true };
  }

  async getAllDeposits(status?: string) {
    const where: Record<string, string> = {};
    if (status && status !== 'all') where.status = status;
    return this.deposits.find({
      where,
      relations: ['profile'],
      order: { created_at: 'DESC' },
      take: 300,
    });
  }

  ensureAdmin(role?: string) {
    if (!role || !ADMIN_ROLES.has(role)) throw new ForbiddenException('Accès admin requis');
  }

  private async createCinetPayDeposit(userId: string, dto: CreateDepositDto) {
    const amount = Number(dto.amount);
    if (!Number.isFinite(amount) || amount < 500 || amount % 5 !== 0) {
      throw new BadRequestException('Le montant doit etre un multiple de 5');
    }

    const apiKey = this.config.get<string>('CINETPAY_APIKEY');
    const apiPassword = this.config.get<string>('CINETPAY_API_PASSWORD');
    const currency = this.config.get<string>('CINETPAY_CURRENCY', 'XAF');
    const apiBaseUrl = this.config.get<string>('PUBLIC_API_URL') ?? this.config.get<string>('BACKEND_PUBLIC_URL');
    const frontendUrl = this.config.get<string>('FRONTEND_URL', 'http://localhost:3000');

    if (!apiKey || !apiPassword || !apiBaseUrl) {
      throw new BadRequestException("CinetPay n'est pas configure sur le serveur");
    }

    const profile = await this.profiles.findOne({ where: { id: userId } });
    const transactionId = `GC${Date.now()}${randomUUID().replace(/-/g, '').slice(0, 10)}`;

    const deposit = this.deposits.create({
      user_id: userId,
      amount,
      provider: 'cinetpay',
      reference: transactionId,
      method: 'cinetpay',
      channel: 'cinetpay',
      currency,
      transaction_ref: transactionId,
      cinetpay_transaction_id: transactionId,
      recipient_name: 'CinetPay',
      tier: dto.tier ?? null!,
      status: 'pending',
    });
    await this.deposits.save(deposit);

    try {
      const returnBase = `${frontendUrl.replace(/\/$/, '')}/deposit?transaction_id=${transactionId}`;
      const init = await this.initializeCinetPayPayment({
        merchant_transaction_id: transactionId,
        amount,
        currency,
        designation: `Depot Game Chenger ${dto.tier ?? ''}`.trim(),
        notify_url: `${apiBaseUrl.replace(/\/$/, '')}/api/deposit/cinetpay/notify`,
        success_url: `${returnBase}&status=success`,
        failed_url:  `${returnBase}&status=failed`,
        channels: this.config.get<string>('CINETPAY_CHANNELS', 'MOBILE_MONEY'),
        lang: 'FR',
        metadata: userId,
        customer_id: userId,
        customer_name: profile?.username ?? 'Client',
        customer_surname: profile?.username ?? 'Game Chenger',
        customer_email: profile?.email,
        customer_phone_number: profile?.phone,
      });

      const paymentToken = init.payment_token ?? null!;
      const paymentUrl = init.payment_url
        ?? (paymentToken ? `https://secure.cinetpay.net/checkout/${paymentToken}` : null!);

      deposit.cinetpay_payment_token = paymentToken;
      deposit.cinetpay_payment_url = paymentUrl;
      await this.deposits.save(deposit);

      return {
        message: 'Redirection vers CinetPay',
        deposit,
        payment_url: deposit.cinetpay_payment_url,
        transaction_id: transactionId,
      };
    } catch (error) {
      deposit.status = 'rejected';
      deposit.admin_note = error instanceof Error ? error.message : 'Initialisation CinetPay impossible';
      deposit.rejection_reason = deposit.admin_note;
      deposit.rejected_at = new Date();
      await this.deposits.save(deposit);
      throw error;
    }
  }

  private async createManualDeposit(userId: string, dto: CreateDepositDto) {
    const amount = Number(dto.amount);
    if (!Number.isFinite(amount) || amount < 500) {
      throw new BadRequestException('Le montant minimum est 500');
    }

    const channel = this.resolveManualChannel(dto.method);
    const recipientPhone = this.getAdminNumbers()[channel];
    if (!recipientPhone) {
      throw new BadRequestException(`Le numéro de réception ${channel.toUpperCase()} n'est pas configuré`);
    }

    const reference = this.generateManualReference();
    const legacyTransactionRef = dto.transaction_ref?.trim();
    const deposit = this.deposits.create({
      user_id: userId,
      amount,
      provider: 'manual',
      reference,
      method: channel,
      channel,
      currency: 'XOF',
      transaction_ref: legacyTransactionRef || null!,
      recipient_name: 'GAME CHANGER',
      recipient_phone: recipientPhone,
      tier: dto.tier ?? null!,
      status: legacyTransactionRef ? 'pending_verification' : 'initiated',
      submitted_at: legacyTransactionRef ? new Date() : null!,
      expires_at: legacyTransactionRef
        ? null!
        : new Date(Date.now() + MANUAL_DEPOSIT_EXPIRY_MINUTES * 60_000),
    });
    await this.deposits.save(deposit);

    return {
      message: legacyTransactionRef
        ? 'Dépôt soumis — en attente de validation admin'
        : 'Demande de dépôt créée',
      deposit,
      recipient: {
        name: deposit.recipient_name,
        phone: deposit.recipient_phone,
      },
    };
  }

  private resolveManualChannel(method: DepositMethod) {
    if ([DepositMethod.MTN, DepositMethod.MOOV, DepositMethod.ORANGE].includes(method)) {
      return method;
    }
    return DepositMethod.ORANGE;
  }

  private generateManualReference() {
    const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    return `GC-${stamp}-${randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase()}`;
  }

  private isCinetPayEnabled() {
    return this.config.get<string>('PAYMENT_PROVIDER') === 'cinetpay'
      || Boolean(this.config.get<string>('CINETPAY_APIKEY') && this.config.get<string>('CINETPAY_API_PASSWORD'));
  }

  private async getAccessToken(): Promise<string> {
    const now = Date.now();
    if (this.cachedToken && this.cachedToken.expiresAt > now + 30_000) {
      return this.cachedToken.value;
    }

    const apiKey = this.config.get<string>('CINETPAY_APIKEY');
    const apiPassword = this.config.get<string>('CINETPAY_API_PASSWORD');

    const res = await fetch(`${CINETPAY_BASE}/v1/oauth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_key: apiKey, api_password: apiPassword }),
    });

    const json = await res.json() as CinetPayTokenResponse & { status?: string; description?: string; code?: number | string };
    const token = json?.data?.token ?? json?.access_token;

    if (!res.ok || !token) {
      const detail = json?.description ?? json?.status ?? 'authentification OAuth impossible';
      throw new BadRequestException(`CinetPay: ${detail}`);
    }

    const expiresIn = json?.expires_in ?? json?.data?.expires_in ?? 3600;
    this.cachedToken = { value: token, expiresAt: now + expiresIn * 1000 };
    return token;
  }

  private async initializeCinetPayPayment(payload: Record<string, unknown>) {
    const token = await this.getAccessToken();
    const res = await fetch(`${CINETPAY_BASE}/v1/payment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json() as CinetPayInitResponse;
    if (!res.ok || !data.payment_token) {
      const err = data.details?.errors
        ? Object.values(data.details.errors).flat().join(', ')
        : data.description ?? data.message ?? 'Erreur CinetPay init';
      throw new BadRequestException(err);
    }
    return data;
  }

  private async checkCinetPayTransaction(transactionId: string) {
    const token = await this.getAccessToken();
    const res = await fetch(`${CINETPAY_BASE}/v1/payment/${encodeURIComponent(transactionId)}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
    const data = await res.json() as CinetPayCheckResponse;
    if (!res.ok) throw new BadRequestException(data.message ?? 'Verification CinetPay impossible');
    return data;
  }
}
