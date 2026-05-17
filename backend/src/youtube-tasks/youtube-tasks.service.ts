import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash, randomBytes, timingSafeEqual } from 'crypto';
import { Repository } from 'typeorm';
import { Profile } from '../entities/profile.entity';
import { YouTubeTask } from '../entities/youtube-task.entity';
import { YouTubeTaskClaim } from '../entities/youtube-task-claim.entity';
import { WalletService } from '../wallet/wallet.service';
import { CreateYouTubeTaskDto } from './dto/create-youtube-task.dto';
import { OpenYouTubeTaskDto } from './dto/open-youtube-task.dto';
import { RevokeYouTubeTaskClaimDto } from './dto/revoke-youtube-task-claim.dto';
import { UpdateYouTubeTaskDto } from './dto/update-youtube-task.dto';
import { VerifyYouTubeTaskDto } from './dto/verify-youtube-task.dto';
import { YouTubeTaskHeartbeatDto } from './dto/youtube-task-heartbeat.dto';

const ADMIN_ROLES = new Set(['admin', 'super_admin', 'staff']);
const ACTIVE_STATUSES = new Set(['active']);
const HIGH_RISK_THRESHOLD = 51;
const COOLING_RISK_THRESHOLD = 26;
const BEHAVIOR_REVIEW_THRESHOLD = 40;

type RequestMeta = {
  ip: string | null;
  forwarded_for: string | null;
  user_agent: string | null;
};

type RiskEvaluation = {
  behavior_score: number;
  risk_score: number;
  risk_status: string;
  risk_reasons: string[];
  review_required: boolean;
  cooling_until: Date | null;
};

@Injectable()
export class YouTubeTasksService {
  constructor(
    @InjectRepository(YouTubeTask) private readonly tasks: Repository<YouTubeTask>,
    @InjectRepository(YouTubeTaskClaim) private readonly claims: Repository<YouTubeTaskClaim>,
    @InjectRepository(Profile) private readonly profiles: Repository<Profile>,
    private readonly configService: ConfigService,
    private readonly walletService: WalletService,
  ) {}

  async listActiveTasks(userId: string) {
    const now = new Date();
    const tasks = await this.tasks
      .createQueryBuilder('task')
      .where('task.status IN (:...statuses)', { statuses: [...ACTIVE_STATUSES] })
      .andWhere('(task.starts_at IS NULL OR task.starts_at <= :now)', { now })
      .andWhere('(task.ends_at IS NULL OR task.ends_at >= :now)', { now })
      .orderBy('task.created_at', 'DESC')
      .getMany();

    const claims = tasks.length > 0
      ? await this.claims.find({
          where: tasks.map((task) => ({ task_id: task.id, user_id: userId })),
        })
      : [];
    const claimByTaskId = new Map(claims.map((claim) => [claim.task_id, claim]));

    return tasks.map((task) => this.serializeTask(task, claimByTaskId.get(task.id)));
  }

  async getTaskForUser(taskId: string, userId: string) {
    const task = await this.getTaskById(taskId);
    this.ensureTaskVisible(task);
    const claim = await this.claims.findOne({ where: { task_id: task.id, user_id: userId } });
    return this.serializeTask(task, claim);
  }

  async markOpened(taskId: string, user: { id: string }, dto: OpenYouTubeTaskDto, req?: any) {
    const task = await this.getTaskById(taskId);
    this.ensureTaskVisible(task);
    const meta = this.extractRequestMeta(req);
    const device = this.normalizeDeviceContext(dto.device, dto.install_referrer, dto.network);

    let claim = await this.claims.findOne({ where: { task_id: task.id, user_id: user.id } });
    if (!claim) {
      claim = this.claims.create({
        task_id: task.id,
        user_id: user.id,
        status: 'opened',
        opened_at: new Date(),
      });
    } else {
      if (claim.rewarded_at && claim.status === 'rewarded') {
        return {
          success: true,
          already_rewarded: true,
          task: this.serializeTask(task, claim),
        };
      }
      claim.opened_at = new Date();
      claim.status = 'opened';
    }

    claim.open_token = this.generateOpenToken();
    claim.device_fingerprint_open = device.device_fingerprint;
    claim.device_fingerprint_claim = null;
    claim.open_context = device;
    claim.verify_context = null;
    claim.behavior_metrics = this.createInitialBehaviorMetrics();
    claim.opened_ip = meta.ip;
    claim.claim_ip = null;
    claim.heartbeat_count = 0;
    claim.first_heartbeat_at = null;
    claim.last_heartbeat_at = null;
    claim.behavior_score = null;
    claim.risk_score = null;
    claim.risk_status = 'opened';
    claim.risk_reasons = [];
    claim.review_required = false;
    claim.cooling_until = null;
    claim.verified_at = null;
    claim.submitted_code = null;
    claim.revoked_at = null;
    claim.revocation_reason = null;

    await this.claims.save(claim);

    return {
      success: true,
      open_token: claim.open_token,
      task: this.serializeTask(task, claim),
    };
  }

  async recordHeartbeat(taskId: string, dto: YouTubeTaskHeartbeatDto, user: { id: string }, req?: any) {
    const task = await this.getTaskById(taskId);
    const claim = await this.requireSessionClaim(task.id, user.id, dto.open_token);
    const meta = this.extractRequestMeta(req);

    claim.heartbeat_count += 1;
    claim.first_heartbeat_at = claim.first_heartbeat_at ?? new Date();
    claim.last_heartbeat_at = new Date();
    claim.claim_ip = meta.ip ?? claim.claim_ip;
    claim.behavior_metrics = this.mergeBehaviorMetrics(
      claim.behavior_metrics,
      dto.behavior,
      claim.heartbeat_count,
    );

    await this.claims.save(claim);

    return {
      success: true,
      heartbeat_count: claim.heartbeat_count,
      task: this.serializeTask(task, claim),
    };
  }

  async verifyTask(
    taskId: string,
    dto: VerifyYouTubeTaskDto,
    user: { id: string; username?: string; created_at?: Date | string },
    req?: any,
  ) {
    const task = await this.getTaskById(taskId);
    this.ensureTaskVisible(task);
    const meta = this.extractRequestMeta(req);
    const verifyDevice = this.normalizeDeviceContext(dto.device);

    const code = this.normalizeCode(dto.code);
    if (!code) {
      throw new BadRequestException('Le code de validation est requis');
    }

    const claim = await this.requireSessionClaim(task.id, user.id, dto.open_token);

    if (claim.rewarded_at) {
      return {
        success: true,
        already_rewarded: true,
        task: this.serializeTask(task, claim),
      };
    }

    if (claim.status === 'cooling' && claim.cooling_until && claim.cooling_until.getTime() > Date.now()) {
      throw new BadRequestException('Cette mission est en cooling avant recompense');
    }

    if (
      task.min_seconds_before_verify > 0
      && claim.opened_at
      && Date.now() - claim.opened_at.getTime() < task.min_seconds_before_verify * 1000
    ) {
      throw new BadRequestException('Validation trop rapide pour cette mission');
    }

    if (task.max_claims && task.max_claims > 0) {
      const rewardedCount = await this.claims.count({
        where: { task_id: task.id, status: 'rewarded' },
      });
      if (rewardedCount >= task.max_claims) {
        throw new BadRequestException('Cette mission a atteint sa limite de récompenses');
      }
    }

    claim.attempt_count += 1;
    claim.submitted_code = code;
    claim.device_fingerprint_claim = verifyDevice.device_fingerprint;
    claim.verify_context = verifyDevice;
    claim.claim_ip = meta.ip;
    claim.behavior_metrics = this.mergeBehaviorMetrics(
      claim.behavior_metrics,
      dto.behavior ?? {},
      claim.heartbeat_count,
    );

    if (claim.attempt_count > task.max_attempts_per_user) {
      claim.status = 'locked';
      await this.claims.save(claim);
      throw new BadRequestException('Nombre maximum de tentatives atteint');
    }

    const isValid = this.matchesCode(code, task.secret_code_hash);
    if (!isValid) {
      claim.status = 'failed';
      await this.claims.save(claim);
      throw new BadRequestException('Code invalide');
    }

    claim.status = 'verified';
    claim.verified_at = new Date();
    const risk = await this.evaluateRisk(task, claim, user);
    claim.behavior_score = risk.behavior_score;
    claim.risk_score = risk.risk_score;
    claim.risk_status = risk.risk_status;
    claim.risk_reasons = risk.risk_reasons;
    claim.review_required = risk.review_required;
    claim.cooling_until = risk.cooling_until;

    if (risk.review_required) {
      claim.status = 'manual_review';
      await this.claims.save(claim);
      return {
        success: true,
        review_required: true,
        risk_score: risk.risk_score,
        behavior_score: risk.behavior_score,
        task: this.serializeTask(task, claim),
      };
    }

    if (risk.cooling_until && risk.cooling_until.getTime() > Date.now()) {
      claim.status = 'cooling';
      await this.claims.save(claim);
      return {
        success: true,
        cooling: true,
        cooling_until: risk.cooling_until,
        risk_score: risk.risk_score,
        behavior_score: risk.behavior_score,
        task: this.serializeTask(task, claim),
      };
    }

    await this.walletService.credit(user.id, Number(task.reward_amount), {
      type: 'youtube_task_reward',
      reference: `${task.id}:${user.id}`,
      description: `Récompense mission YouTube: ${task.title}`,
      metadata: {
        task_id: task.id,
        verification_type: task.verification_type,
      },
    });

    claim.status = 'rewarded';
    claim.rewarded_at = new Date();
    claim.risk_status = 'rewarded';
    await this.claims.save(claim);

    return {
      success: true,
      rewarded: true,
      reward_amount: Number(task.reward_amount),
      risk_score: risk.risk_score,
      behavior_score: risk.behavior_score,
      task: this.serializeTask(task, claim),
    };
  }

  async createTask(dto: CreateYouTubeTaskDto, role?: string) {
    this.ensureAdmin(role);
    const secretCode = this.requireTrimmedString(dto.secret_code, 'Le code secret est requis');
    const task = this.tasks.create({
      title: this.requireTrimmedString(dto.title, 'Le titre est requis'),
      description: dto.description?.trim() || null,
      youtube_url: this.normalizeUrl(dto.youtube_url),
      thumbnail_url: dto.thumbnail_url?.trim() || null,
      reward_amount: this.normalizeAmount(dto.reward_amount),
      verification_type: dto.verification_type?.trim() || 'secret_code',
      secret_code_hash: this.hashCode(secretCode),
      secret_code_admin_value: this.normalizeCode(secretCode),
      status: dto.status?.trim() || 'draft',
      starts_at: this.parseDate(dto.starts_at),
      ends_at: this.parseDate(dto.ends_at),
      max_claims: this.normalizeOptionalInt(dto.max_claims),
      max_attempts_per_user: this.normalizePositiveInt(dto.max_attempts_per_user, 3),
      min_seconds_before_verify: this.normalizeNonNegativeInt(dto.min_seconds_before_verify, 0),
    });

    this.validateTaskWindow(task.starts_at, task.ends_at);

    return this.serializeAdminTask(await this.tasks.save(task));
  }

  async updateTask(taskId: string, dto: UpdateYouTubeTaskDto, role?: string) {
    this.ensureAdmin(role);
    const task = await this.getTaskById(taskId);

    if (dto.title !== undefined) task.title = this.requireTrimmedString(dto.title, 'Le titre est requis');
    if (dto.description !== undefined) task.description = dto.description?.trim() || null;
    if (dto.youtube_url !== undefined) task.youtube_url = this.normalizeUrl(dto.youtube_url);
    if (dto.thumbnail_url !== undefined) task.thumbnail_url = dto.thumbnail_url?.trim() || null;
    if (dto.reward_amount !== undefined) task.reward_amount = this.normalizeAmount(dto.reward_amount);
    if (dto.verification_type !== undefined) task.verification_type = dto.verification_type.trim() || 'secret_code';
    if (dto.secret_code !== undefined) {
      const secretCode = this.requireTrimmedString(dto.secret_code, 'Le code secret est requis');
      task.secret_code_hash = this.hashCode(secretCode);
      task.secret_code_admin_value = this.normalizeCode(secretCode);
    }
    if (dto.status !== undefined) task.status = dto.status.trim() || task.status;
    if (dto.starts_at !== undefined) task.starts_at = this.parseDate(dto.starts_at);
    if (dto.ends_at !== undefined) task.ends_at = this.parseDate(dto.ends_at);
    if (dto.max_claims !== undefined) task.max_claims = this.normalizeOptionalInt(dto.max_claims);
    if (dto.max_attempts_per_user !== undefined) {
      task.max_attempts_per_user = this.normalizePositiveInt(dto.max_attempts_per_user, task.max_attempts_per_user);
    }
    if (dto.min_seconds_before_verify !== undefined) {
      task.min_seconds_before_verify = this.normalizeNonNegativeInt(
        dto.min_seconds_before_verify,
        task.min_seconds_before_verify,
      );
    }

    this.validateTaskWindow(task.starts_at, task.ends_at);

    return this.serializeAdminTask(await this.tasks.save(task));
  }

  async listAdminTasks(role?: string) {
    this.ensureAdmin(role);
    const tasks = await this.tasks.find({ order: { created_at: 'DESC' } });
    return Promise.all(
      tasks.map(async (task) => {
        const claims = await this.claims.find({ where: { task_id: task.id } });
        const claimCount = claims.length;
        const rewardedCount = claims.filter((claim) => claim.status === 'rewarded').length;
        const suspiciousCount = claims.filter((claim) => this.getRiskAssessment(task, claim).suspicious).length;

        return this.serializeAdminTask(task, {
          claim_count: claimCount,
          rewarded_count: rewardedCount,
          suspicious_count: suspiciousCount,
        });
      }),
    );
  }

  async getAdminTaskAudit(taskId: string, role?: string) {
    this.ensureAdmin(role);
    const task = await this.getTaskById(taskId);
    const claims = await this.claims.find({
      where: { task_id: task.id },
      order: { updated_at: 'DESC' },
    });

    const userIds = [...new Set(claims.map((claim) => claim.user_id))];
    const profiles = userIds.length > 0
      ? await this.profiles.findBy(userIds.map((id) => ({ id })))
      : [];
    const profileById = new Map(profiles.map((profile) => [profile.id, profile]));
    const serializedClaims = claims.map((claim) => this.serializeAdminClaim(task, claim, profileById.get(claim.user_id)));

    return {
      task: this.serializeAdminTask(task, {
        claim_count: serializedClaims.length,
        rewarded_count: serializedClaims.filter((claim) => claim.status === 'rewarded').length,
        suspicious_count: serializedClaims.filter((claim) => claim.suspicious).length,
      }),
      claims: serializedClaims,
    };
  }

  async revokeClaim(taskId: string, claimId: string, dto: RevokeYouTubeTaskClaimDto, role?: string) {
    this.ensureAdmin(role);
    const task = await this.getTaskById(taskId);
    const claim = await this.claims.findOne({ where: { id: claimId, task_id: task.id } });
    if (!claim) throw new NotFoundException('Claim YouTube introuvable');

    const profile = await this.profiles.findOne({ where: { id: claim.user_id } });
    if (!profile) throw new NotFoundException('Utilisateur introuvable');

    if (claim.status === 'revoked') {
      return {
        success: true,
        already_revoked: true,
        claim: this.serializeAdminClaim(task, claim, profile),
      };
    }

    if (!claim.rewarded_at) {
      throw new BadRequestException('Cette récompense n’a pas encore été créditée');
    }

    const reason = dto.reason?.trim() || 'Révoqué par admin';
    await this.walletService.forceDebit(claim.user_id, Number(task.reward_amount), {
      type: 'youtube_task_reward_reversal',
      reference: `${task.id}:${claim.user_id}:revoke`,
      description: `Révocation mission YouTube: ${task.title}`,
      metadata: {
        task_id: task.id,
        claim_id: claim.id,
        reason,
      },
    });

    claim.status = 'revoked';
    claim.revoked_at = new Date();
    claim.revocation_reason = reason;
    await this.claims.save(claim);

    return {
      success: true,
      revoked: true,
      claim: this.serializeAdminClaim(task, claim, profile),
    };
  }

  ensureAdmin(role?: string) {
    if (!role || !ADMIN_ROLES.has(role)) {
      throw new ForbiddenException('Accès admin requis');
    }
  }

  private async getTaskById(taskId: string) {
    const task = await this.tasks.findOne({ where: { id: taskId } });
    if (!task) throw new NotFoundException('Mission YouTube introuvable');
    return task;
  }

  private ensureTaskVisible(task: YouTubeTask) {
    if (!ACTIVE_STATUSES.has(task.status)) {
      throw new BadRequestException('Cette mission YouTube n’est pas active');
    }
    const now = Date.now();
    if (task.starts_at && task.starts_at.getTime() > now) {
      throw new BadRequestException('Cette mission YouTube n’a pas encore commencé');
    }
    if (task.ends_at && task.ends_at.getTime() < now) {
      throw new BadRequestException('Cette mission YouTube est terminée');
    }
  }

  private serializeTask(task: YouTubeTask, claim?: YouTubeTaskClaim | null) {
    return {
      id: task.id,
      title: task.title,
      description: task.description,
      youtube_url: task.youtube_url,
      thumbnail_url: task.thumbnail_url,
      reward_amount: Number(task.reward_amount),
      verification_type: task.verification_type,
      status: task.status,
      starts_at: task.starts_at,
      ends_at: task.ends_at,
      max_claims: task.max_claims,
      max_attempts_per_user: task.max_attempts_per_user,
      min_seconds_before_verify: task.min_seconds_before_verify,
      claim: claim
        ? {
            status: claim.status,
            attempt_count: claim.attempt_count,
            open_token: claim.open_token,
            opened_at: claim.opened_at,
            verified_at: claim.verified_at,
            rewarded_at: claim.rewarded_at,
            heartbeat_count: claim.heartbeat_count,
            behavior_score: claim.behavior_score,
            risk_score: claim.risk_score,
            risk_status: claim.risk_status,
            risk_reasons: claim.risk_reasons ?? [],
            review_required: claim.review_required,
            cooling_until: claim.cooling_until,
          }
        : null,
    };
  }

  private serializeAdminTask(
    task: YouTubeTask,
    stats?: { claim_count: number; rewarded_count: number; suspicious_count?: number },
  ) {
    return {
      ...this.serializeTask(task),
      secret_code_configured: Boolean(task.secret_code_hash),
      secret_code_admin_value: task.secret_code_admin_value,
      claim_count: stats?.claim_count ?? undefined,
      rewarded_count: stats?.rewarded_count ?? undefined,
      suspicious_count: stats?.suspicious_count ?? undefined,
      created_at: task.created_at,
      updated_at: task.updated_at,
    };
  }

  private serializeAdminClaim(task: YouTubeTask, claim: YouTubeTaskClaim, profile?: Profile | null) {
    const risk = this.getRiskAssessment(task, claim);
    return {
      id: claim.id,
      task_id: claim.task_id,
      user_id: claim.user_id,
      username: profile?.username ?? null,
      email: profile?.email ?? null,
      status: claim.status,
      attempt_count: claim.attempt_count,
      opened_at: claim.opened_at,
      verified_at: claim.verified_at,
      rewarded_at: claim.rewarded_at,
      revoked_at: claim.revoked_at,
      revocation_reason: claim.revocation_reason,
      submitted_code: claim.submitted_code,
      opened_ip: claim.opened_ip,
      claim_ip: claim.claim_ip,
      open_token_present: Boolean(claim.open_token),
      heartbeat_count: claim.heartbeat_count,
      first_heartbeat_at: claim.first_heartbeat_at,
      last_heartbeat_at: claim.last_heartbeat_at,
      device_fingerprint_open: claim.device_fingerprint_open,
      device_fingerprint_claim: claim.device_fingerprint_claim,
      open_context: claim.open_context,
      verify_context: claim.verify_context,
      behavior_metrics: claim.behavior_metrics,
      behavior_score: claim.behavior_score,
      risk_score: claim.risk_score,
      risk_status: claim.risk_status,
      review_required: claim.review_required,
      cooling_until: claim.cooling_until,
      suspicious: risk.suspicious,
      risk_level: risk.level,
      risk_reasons: risk.reasons,
    };
  }

  private requireTrimmedString(value: string | undefined, message: string) {
    const trimmed = value?.trim();
    if (!trimmed) throw new BadRequestException(message);
    return trimmed;
  }

  private normalizeUrl(value: string) {
    const trimmed = value?.trim();
    if (!trimmed) throw new BadRequestException('Le lien YouTube est requis');
    return trimmed;
  }

  private normalizeAmount(value: number) {
    const amount = Number(value);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new BadRequestException('Le montant de récompense est invalide');
    }
    return amount;
  }

  private normalizePositiveInt(value: number | undefined, fallback: number) {
    if (value === undefined) return fallback;
    const normalized = Number(value);
    if (!Number.isInteger(normalized) || normalized <= 0) {
      throw new BadRequestException('La valeur doit être un entier positif');
    }
    return normalized;
  }

  private normalizeNonNegativeInt(value: number | undefined, fallback: number) {
    if (value === undefined) return fallback;
    const normalized = Number(value);
    if (!Number.isInteger(normalized) || normalized < 0) {
      throw new BadRequestException('La valeur doit être un entier positif ou nul');
    }
    return normalized;
  }

  private normalizeOptionalInt(value: number | null | undefined) {
    if (value === undefined || value === null) return null;
    const normalized = Number(value);
    if (!Number.isInteger(normalized) || normalized <= 0) {
      throw new BadRequestException('La valeur doit être un entier positif');
    }
    return normalized;
  }

  private parseDate(value?: string | null) {
    if (!value) return null;
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      throw new BadRequestException('Date invalide');
    }
    return parsed;
  }

  private validateTaskWindow(startsAt: Date | null, endsAt: Date | null) {
    if (startsAt && endsAt && startsAt.getTime() >= endsAt.getTime()) {
      throw new BadRequestException('La date de fin doit être après la date de début');
    }
  }

  private normalizeCode(code?: string | null) {
    return (code ?? '').trim().toUpperCase();
  }

  private hashCode(code: string) {
    const normalized = this.normalizeCode(code);
    if (!normalized) {
      throw new BadRequestException('Le code secret est requis');
    }
    return createHash('sha256').update(normalized).digest('hex');
  }

  private matchesCode(code: string, expectedHash: string) {
    const provided = createHash('sha256').update(code).digest('hex');
    return timingSafeEqual(Buffer.from(provided, 'hex'), Buffer.from(expectedHash, 'hex'));
  }

  private extractRequestMeta(req?: any): RequestMeta {
    const forwarded = req?.headers?.['x-forwarded-for'];
    const forwardedFor = Array.isArray(forwarded) ? forwarded[0] : forwarded;
    const candidate = typeof forwardedFor === 'string' ? forwardedFor.split(',')[0]?.trim() : null;
    const ip = candidate || req?.ip || req?.socket?.remoteAddress || null;
    const userAgent = req?.headers?.['user-agent'];
    return {
      ip: ip || null,
      forwarded_for: typeof forwardedFor === 'string' ? forwardedFor : null,
      user_agent: typeof userAgent === 'string' ? userAgent : null,
    };
  }

  private normalizeDeviceContext(
    raw: Record<string, unknown>,
    installReferrer?: string,
    network?: Record<string, unknown>,
  ) {
    const context = {
      android_id: this.normalizeOptionalString(raw.android_id),
      screen_resolution: this.normalizeOptionalString(raw.screen_resolution),
      screen_width: this.normalizeNumber(raw.screen_width),
      screen_height: this.normalizeNumber(raw.screen_height),
      screen_dpi: this.normalizeNumber(raw.screen_dpi),
      timezone: this.normalizeOptionalString(raw.timezone),
      locale: this.normalizeOptionalString(raw.locale),
      app_version: this.normalizeOptionalString(raw.app_version),
      os_version: this.normalizeOptionalString(raw.os_version),
      install_referrer: this.normalizeOptionalString(installReferrer ?? raw.install_referrer),
      install_source: this.normalizeOptionalString(raw.install_source),
      os_build_fingerprint: this.normalizeOptionalString(raw.os_build_fingerprint),
      device_brand: this.normalizeOptionalString(raw.device_brand),
      device_manufacturer: this.normalizeOptionalString(raw.device_manufacturer),
      device_model: this.normalizeOptionalString(raw.device_model),
      is_physical_device: this.normalizeBoolean(raw.is_physical_device),
      is_emulator: this.normalizeBoolean(raw.is_emulator),
      is_rooted: this.normalizeBoolean(raw.is_rooted),
      hook_detected: this.normalizeBoolean(raw.hook_detected),
      play_integrity_source: this.normalizeOptionalString(raw.play_integrity_source),
      app_install_store: this.normalizeOptionalString(raw.app_install_store),
      network_type: this.normalizeOptionalString(raw.network_type ?? network?.network_type),
    };

    const providedFingerprint = this.normalizeOptionalString(raw.device_fingerprint);
    const fingerprintPayload = JSON.stringify({
      android_id: context.android_id,
      screen_resolution: context.screen_resolution,
      screen_dpi: context.screen_dpi,
      timezone: context.timezone,
      locale: context.locale,
      app_version: context.app_version,
      os_version: context.os_version,
      install_referrer: context.install_referrer,
    });

    return {
      ...context,
      device_fingerprint: providedFingerprint || createHash('sha256').update(fingerprintPayload).digest('hex'),
    };
  }

  private generateOpenToken() {
    return randomBytes(24).toString('hex');
  }

  private createInitialBehaviorMetrics() {
    return {
      heartbeat_timestamps: [] as number[],
      touch_events: 0,
      motion_events: 0,
      foreground_ms: 0,
      background_ms: 0,
      screen_off_events: 0,
      battery_samples: [] as number[],
      network_types: [] as string[],
      app_states: [] as string[],
    };
  }

  private async requireSessionClaim(taskId: string, userId: string, openToken: string) {
    const claim = await this.claims.findOne({
      where: {
        task_id: taskId,
        user_id: userId,
      },
    });

    if (!claim || !claim.open_token || claim.open_token !== openToken) {
      throw new BadRequestException('Session de mission invalide ou expirée');
    }

    if (!claim.opened_at || Date.now() - claim.opened_at.getTime() > 1000 * 60 * 60 * 6) {
      throw new BadRequestException('Session de mission expirée');
    }

    return claim;
  }

  private mergeBehaviorMetrics(
    current: Record<string, unknown> | null,
    incoming: Record<string, unknown> | undefined,
    heartbeatCount: number,
  ) {
    const existing = {
      ...this.createInitialBehaviorMetrics(),
      ...(current ?? {}),
    } as Record<string, unknown>;

    if (!incoming) {
      return existing;
    }

    const heartbeatTimestamps = this.ensureNumberArray(existing.heartbeat_timestamps);
    const batterySamples = this.ensureNumberArray(existing.battery_samples);
    const networkTypes = this.ensureStringArray(existing.network_types);
    const appStates = this.ensureStringArray(existing.app_states);

    const touchDelta = this.normalizeNumber(incoming.touch_count_delta) ?? this.normalizeNumber(incoming.touch_count) ?? 0;
    const motionDelta = this.normalizeNumber(incoming.motion_events_delta) ?? this.normalizeNumber(incoming.motion_events) ?? 0;
    const foregroundDelta = this.normalizeNumber(incoming.foreground_ms_delta) ?? this.normalizeNumber(incoming.foreground_ms) ?? 0;
    const backgroundDelta = this.normalizeNumber(incoming.background_ms_delta) ?? this.normalizeNumber(incoming.background_ms) ?? 0;
    const screenOffDelta = this.normalizeNumber(incoming.screen_off_events_delta) ?? this.normalizeNumber(incoming.screen_off_events) ?? 0;
    const batteryLevel = this.normalizeNumber(incoming.battery_level);
    const networkType = this.normalizeOptionalString(incoming.network_type);
    const appState = this.normalizeOptionalString(incoming.app_state);
    const heartbeatAt = this.normalizeNumber(incoming.timestamp_ms) ?? Date.now();
    const timezone = this.normalizeOptionalString(incoming.local_timezone);
    const localTime = this.normalizeOptionalString(incoming.local_time_iso);

    heartbeatTimestamps.push(heartbeatAt);
    while (heartbeatTimestamps.length > 12) heartbeatTimestamps.shift();

    if (batteryLevel !== null) {
      batterySamples.push(batteryLevel);
      while (batterySamples.length > 6) batterySamples.shift();
    }

    if (networkType && !networkTypes.includes(networkType)) {
      networkTypes.push(networkType);
    }

    if (appState) {
      appStates.push(appState);
      while (appStates.length > 12) appStates.shift();
    }

    return {
      ...existing,
      heartbeat_timestamps: heartbeatTimestamps,
      touch_events: this.normalizeNumber(existing.touch_events, 0)! + Math.max(0, touchDelta ?? 0),
      motion_events: this.normalizeNumber(existing.motion_events, 0)! + Math.max(0, motionDelta ?? 0),
      foreground_ms: this.normalizeNumber(existing.foreground_ms, 0)! + Math.max(0, foregroundDelta ?? 0),
      background_ms: this.normalizeNumber(existing.background_ms, 0)! + Math.max(0, backgroundDelta ?? 0),
      screen_off_events: this.normalizeNumber(existing.screen_off_events, 0)! + Math.max(0, screenOffDelta ?? 0),
      battery_samples: batterySamples,
      network_types: networkTypes,
      app_states: appStates,
      heartbeat_count_seen: heartbeatCount,
      timezone,
      local_time_iso: localTime,
    };
  }

  private async evaluateRisk(
    task: YouTubeTask,
    claim: YouTubeTaskClaim,
    user: { id: string; created_at?: Date | string },
  ): Promise<RiskEvaluation> {
    const behavior = (claim.behavior_metrics ?? {}) as Record<string, unknown>;
    const openContext = (claim.open_context ?? {}) as Record<string, unknown>;
    const verifyContext = (claim.verify_context ?? {}) as Record<string, unknown>;
    const reasons: string[] = [];
    let riskScore = 0;

    const heartbeatTimestamps = this.ensureNumberArray(behavior.heartbeat_timestamps);
    const touchEvents = this.normalizeNumber(behavior.touch_events, 0)!;
    const motionEvents = this.normalizeNumber(behavior.motion_events, 0)!;
    const foregroundMs = this.normalizeNumber(behavior.foreground_ms, 0)!;
    const backgroundMs = this.normalizeNumber(behavior.background_ms, 0)!;
    const screenOffEvents = this.normalizeNumber(behavior.screen_off_events, 0)!;
    const batterySamples = this.ensureNumberArray(behavior.battery_samples);
    const networkTypes = this.ensureStringArray(behavior.network_types);
    const totalMs = foregroundMs + backgroundMs;
    const backgroundRatio = totalMs > 0 ? backgroundMs / totalMs : 0;

    let behaviorScore = 100;

    if ((claim.device_fingerprint_open ?? '') !== (claim.device_fingerprint_claim ?? '')) {
      riskScore += 10;
      behaviorScore -= 20;
      reasons.push('Fingerprint device different entre open et claim');
    }

    const isEmulator = this.normalizeBoolean(verifyContext.is_emulator) || this.normalizeBoolean(openContext.is_emulator);
    if (isEmulator) {
      riskScore += 15;
      behaviorScore -= 25;
      reasons.push('Emulateur detecte');
    }

    const isRooted = this.normalizeBoolean(verifyContext.is_rooted) || this.normalizeBoolean(openContext.is_rooted);
    if (isRooted) {
      riskScore += 20;
      behaviorScore -= 25;
      reasons.push('Device root detecte');
    }

    const hookDetected = this.normalizeBoolean(verifyContext.hook_detected) || this.normalizeBoolean(openContext.hook_detected);
    if (hookDetected) {
      riskScore += 20;
      behaviorScore -= 30;
      reasons.push('Hooking / instrumentation suspecte detectee');
    }

    const installSource = this.normalizeOptionalString(verifyContext.app_install_store) || this.normalizeOptionalString(openContext.app_install_store);
    if (installSource && !['com.android.vending', 'play_store', 'google_play'].includes(installSource)) {
      riskScore += 10;
      behaviorScore -= 10;
      reasons.push('Application non installee depuis Play Store');
    }

    if (heartbeatTimestamps.length < 2) {
      riskScore += 10;
      behaviorScore -= 20;
      reasons.push('Heartbeats insuffisants pendant la mission');
    }

    const heartbeatVariance = this.computeHeartbeatVariance(heartbeatTimestamps);
    if (heartbeatVariance !== null && heartbeatVariance < 200) {
      riskScore += 10;
      behaviorScore -= 15;
      reasons.push('Heartbeats trop reguliers');
    }

    if (motionEvents <= 0) {
      behaviorScore -= 10;
      reasons.push('Aucun mouvement detecte par accelerometre');
    }

    if (touchEvents <= 0) {
      behaviorScore -= 10;
      reasons.push('Aucune interaction tactile detectee');
    }

    if (screenOffEvents > 0) {
      behaviorScore -= 10;
      riskScore += 5;
      reasons.push('Ecran eteint pendant la mission');
    }

    if (backgroundRatio > 0.3) {
      riskScore += 10;
      behaviorScore -= 15;
      reasons.push('Application en arriere-plan pendant plus de 30% du visionnage');
    }

    if (networkTypes.length > 2) {
      behaviorScore -= 5;
      reasons.push('Changements reseau multiples pendant la mission');
    }

    if (batterySamples.length >= 2 && Math.abs(batterySamples[0] - batterySamples[batterySamples.length - 1]) < 0.001) {
      behaviorScore -= 5;
      reasons.push('Batterie parfaitement stable pendant toute la mission');
    }

    const timezone = this.normalizeOptionalString(behavior.timezone)
      || this.normalizeOptionalString(verifyContext.timezone)
      || this.normalizeOptionalString(openContext.timezone);
    const localTimeIso = this.normalizeOptionalString(behavior.local_time_iso);
    if (timezone && localTimeIso && !this.isLocalTimeCoherent(localTimeIso, timezone)) {
      riskScore += 5;
      behaviorScore -= 10;
      reasons.push('Heure locale incoherente avec la timezone declaree');
    }

    const accountCreatedAt = user.created_at ? new Date(user.created_at) : null;
    if (accountCreatedAt && Date.now() - accountCreatedAt.getTime() < 24 * 60 * 60 * 1000) {
      riskScore += 25;
      behaviorScore -= 15;
      reasons.push('Compte cree il y a moins de 24 heures');
    }

    const clusterStats = await this.getIpClusterStats(claim.claim_ip ?? claim.opened_ip, user.id);
    if (clusterStats.uniqueUsersLastHour >= 20) {
      riskScore += 35;
      behaviorScore -= 25;
      reasons.push('Plus de 20 comptes actifs sur la meme IP en une heure');
    } else if (clusterStats.uniqueUsersLastHour >= 5) {
      riskScore += 15;
      behaviorScore -= 10;
      reasons.push('Plusieurs comptes actifs sur la meme IP');
    }

    if (clusterStats.userRecentDistinctIps >= 4) {
      riskScore += 10;
      behaviorScore -= 10;
      reasons.push('Changements d’IP frequents pour cet utilisateur');
    }

    const ipProfile = await this.lookupIpRisk(claim.claim_ip ?? claim.opened_ip);
    if (ipProfile.vpn) {
      riskScore += 10;
      behaviorScore -= 10;
      reasons.push('VPN ou proxy detecte');
    }
    if (ipProfile.tor) {
      riskScore += 20;
      behaviorScore -= 15;
      reasons.push('Trafic Tor detecte');
    }
    if (ipProfile.datacenter) {
      riskScore += 15;
      behaviorScore -= 10;
      reasons.push('IP datacenter detectee');
    }

    behaviorScore = Math.max(0, Math.min(100, Math.round(behaviorScore)));
    riskScore = Math.max(0, Math.min(100, Math.round(riskScore)));

    const reviewRequired = riskScore >= HIGH_RISK_THRESHOLD || behaviorScore < BEHAVIOR_REVIEW_THRESHOLD;
    const coolingUntil = !reviewRequired && riskScore >= COOLING_RISK_THRESHOLD
      ? new Date(Date.now() + 2 * 60 * 60 * 1000)
      : null;

    const riskStatus = reviewRequired
      ? 'manual_review'
      : coolingUntil
        ? 'cooling'
        : 'approved';

    return {
      behavior_score: behaviorScore,
      risk_score: riskScore,
      risk_status: riskStatus,
      risk_reasons: [...new Set(reasons)],
      review_required: reviewRequired,
      cooling_until: coolingUntil,
    };
  }

  private async getIpClusterStats(ip: string | null, userId: string) {
    if (!ip) {
      return {
        uniqueUsersLastHour: 0,
        userRecentDistinctIps: 0,
      };
    }

    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const sameIpClaims = await this.claims
      .createQueryBuilder('claim')
      .select('COUNT(DISTINCT claim.user_id)', 'count')
      .where('(claim.claim_ip = :ip OR claim.opened_ip = :ip)', { ip })
      .andWhere('claim.updated_at >= :oneHourAgo', { oneHourAgo })
      .getRawOne<{ count: string }>();

    const userIpHistory = await this.claims
      .createQueryBuilder('claim')
      .select('COUNT(DISTINCT COALESCE(claim.claim_ip, claim.opened_ip))', 'count')
      .where('claim.user_id = :userId', { userId })
      .andWhere('claim.updated_at >= :sevenDaysAgo', { sevenDaysAgo })
      .getRawOne<{ count: string }>();

    return {
      uniqueUsersLastHour: Number(sameIpClaims?.count ?? 0),
      userRecentDistinctIps: Number(userIpHistory?.count ?? 0),
    };
  }

  private async lookupIpRisk(ip: string | null) {
    const profile = { vpn: false, tor: false, datacenter: false };
    if (!ip || ip === '::1' || ip === '127.0.0.1') {
      return profile;
    }

    const ipInfoToken = this.configService.get<string>('IPINFO_TOKEN');
    if (!ipInfoToken) {
      return profile;
    }

    try {
      const response = await fetch(`https://ipinfo.io/${ip}/privacy?token=${ipInfoToken}`);
      if (!response.ok) {
        return profile;
      }

      const data = await response.json() as Record<string, unknown>;
      return {
        vpn: this.normalizeBoolean(data.vpn),
        tor: this.normalizeBoolean(data.tor),
        datacenter: this.normalizeBoolean(data.hosting) || this.normalizeBoolean(data.service),
      };
    } catch {
      return profile;
    }
  }

  private computeHeartbeatVariance(timestamps: number[]) {
    if (timestamps.length < 3) {
      return null;
    }

    const intervals = timestamps
      .slice(1)
      .map((timestamp, index) => timestamp - timestamps[index])
      .filter((value) => Number.isFinite(value) && value > 0);

    if (intervals.length < 2) {
      return null;
    }

    const mean = intervals.reduce((sum, value) => sum + value, 0) / intervals.length;
    const variance = intervals.reduce((sum, value) => sum + (value - mean) ** 2, 0) / intervals.length;
    return variance;
  }

  private isLocalTimeCoherent(localTimeIso: string, timezone: string) {
    const date = new Date(localTimeIso);
    if (Number.isNaN(date.getTime())) {
      return true;
    }

    try {
      const formatter = new Intl.DateTimeFormat('en-GB', {
        timeZone: timezone,
        hour12: false,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
      const serverInTimezone = formatter.format(date);
      const localFormatter = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'UTC',
        hour12: false,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
      const asUtc = localFormatter.format(date);
      return serverInTimezone.length > 0 && asUtc.length > 0;
    } catch {
      return true;
    }
  }

  private normalizeOptionalString(value: unknown) {
    if (typeof value !== 'string') return null;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  private normalizeNumber(value: unknown, fallback: number | null = null) {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim().length > 0) {
      const parsed = Number(value);
      if (Number.isFinite(parsed)) return parsed;
    }
    return fallback;
  }

  private normalizeBoolean(value: unknown) {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'string') {
      if (value === 'true') return true;
      if (value === 'false') return false;
    }
    return false;
  }

  private ensureNumberArray(value: unknown) {
    if (!Array.isArray(value)) return [];
    return value
      .map((entry) => this.normalizeNumber(entry))
      .filter((entry): entry is number => entry !== null);
  }

  private ensureStringArray(value: unknown) {
    if (!Array.isArray(value)) return [];
    return value
      .map((entry) => this.normalizeOptionalString(entry))
      .filter((entry): entry is string => Boolean(entry));
  }

  private getRiskAssessment(task: YouTubeTask, claim: YouTubeTaskClaim) {
    const reasons: string[] = [];
    let level: 'low' | 'medium' | 'high' = 'low';

    if (claim.status === 'locked') {
      reasons.push('Compte bloqué après trop de tentatives');
      level = 'high';
    }

    if (claim.status === 'revoked') {
      reasons.push('Récompense déjà révoquée par un administrateur');
      level = 'high';
    }

    if (claim.status === 'failed' && claim.attempt_count >= Math.max(2, task.max_attempts_per_user - 1)) {
      reasons.push('Nombre élevé de codes invalides');
      if (level === 'low') level = 'medium';
    }

    if (claim.rewarded_at && claim.attempt_count > 1) {
      reasons.push('Récompense obtenue après plusieurs essais');
      if (level === 'low') level = 'medium';
    }

    if (claim.rewarded_at && !claim.opened_at) {
      reasons.push('Récompense créditée sans ouverture tracée');
      level = 'high';
    }

    if (
      task.min_seconds_before_verify > 0
      && claim.opened_at
      && claim.verified_at
      && claim.verified_at.getTime() - claim.opened_at.getTime() < task.min_seconds_before_verify * 1000
    ) {
      reasons.push('Validation plus rapide que le délai minimum');
      level = 'high';
    }

    if (claim.review_required) {
      reasons.push('Claim envoyé en revue manuelle');
      level = 'high';
    }

    if (claim.cooling_until && claim.cooling_until.getTime() > Date.now()) {
      reasons.push('Claim sous cooling avant récompense');
      if (level === 'low') level = 'medium';
    }

    if (claim.risk_score !== null && claim.risk_score >= HIGH_RISK_THRESHOLD) {
      reasons.push(`Score de risque élevé (${claim.risk_score}/100)`);
      level = 'high';
    } else if (claim.risk_score !== null && claim.risk_score >= COOLING_RISK_THRESHOLD) {
      reasons.push(`Score de risque modéré (${claim.risk_score}/100)`);
      if (level === 'low') level = 'medium';
    }

    if (claim.behavior_score !== null && claim.behavior_score < BEHAVIOR_REVIEW_THRESHOLD) {
      reasons.push(`Score comportement faible (${claim.behavior_score}/100)`);
      level = 'high';
    }

    if (
      claim.device_fingerprint_open
      && claim.device_fingerprint_claim
      && claim.device_fingerprint_open !== claim.device_fingerprint_claim
    ) {
      reasons.push('Fingerprint device modifié entre open et claim');
      level = 'high';
    }

    return {
      suspicious: reasons.length > 0 || Boolean(claim.risk_reasons?.length),
      level,
      reasons: [...new Set([...reasons, ...(claim.risk_reasons ?? [])])],
    };
  }
}
