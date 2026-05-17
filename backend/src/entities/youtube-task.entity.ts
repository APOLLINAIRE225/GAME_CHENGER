import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('youtube_tasks')
export class YouTubeTask {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column()
  youtube_url: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  thumbnail_url: string | null;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  reward_amount: number;

  @Column({ default: 'secret_code' })
  verification_type: string;

  @Column()
  secret_code_hash: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  secret_code_admin_value: string | null;

  @Column({ default: 'draft' })
  status: string;

  @Column({ type: 'timestamptz', nullable: true })
  starts_at: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  ends_at: Date | null;

  @Column({ type: 'int', nullable: true })
  max_claims: number | null;

  @Column({ type: 'int', default: 3 })
  max_attempts_per_user: number;

  @Column({ type: 'int', default: 0 })
  min_seconds_before_verify: number;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
