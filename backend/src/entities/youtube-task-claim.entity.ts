import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('youtube_task_claims')
@Index(['task_id', 'user_id'], { unique: true })
export class YouTubeTaskClaim {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  task_id: string;

  @Column({ type: 'uuid' })
  user_id: string;

  @Column({ default: 'pending' })
  status: string;

  @Column({ type: 'int', default: 0 })
  attempt_count: number;

  @Column({ type: 'varchar', length: 120, nullable: true })
  open_token: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  device_fingerprint_open: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  device_fingerprint_claim: string | null;

  @Column({ type: 'jsonb', nullable: true })
  open_context: Record<string, unknown> | null;

  @Column({ type: 'jsonb', nullable: true })
  verify_context: Record<string, unknown> | null;

  @Column({ type: 'jsonb', nullable: true })
  behavior_metrics: Record<string, unknown> | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  opened_ip: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  claim_ip: string | null;

  @Column({ type: 'int', default: 0 })
  heartbeat_count: number;

  @Column({ type: 'timestamptz', nullable: true })
  first_heartbeat_at: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  last_heartbeat_at: Date | null;

  @Column({ type: 'int', nullable: true })
  behavior_score: number | null;

  @Column({ type: 'int', nullable: true })
  risk_score: number | null;

  @Column({ type: 'varchar', length: 32, nullable: true })
  risk_status: string | null;

  @Column({ type: 'jsonb', nullable: true })
  risk_reasons: string[] | null;

  @Column({ type: 'boolean', default: false })
  review_required: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  cooling_until: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  opened_at: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  verified_at: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  rewarded_at: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  revoked_at: Date | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  revocation_reason: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  submitted_code: string | null;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
