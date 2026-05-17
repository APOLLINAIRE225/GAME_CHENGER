import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('spin_wheel_history')
export class SpinWheelHistory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  user_id: string;

  @Column()
  segment_key: string;

  @Column()
  reward_type: string;

  @Column()
  reward_label: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  reward_value: number;

  @Column({ type: 'decimal', precision: 6, scale: 2, default: 1 })
  vip_multiplier: number;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, unknown> | null;

  @CreateDateColumn()
  created_at: Date;
}
