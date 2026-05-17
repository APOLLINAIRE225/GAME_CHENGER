import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('marketplace_rewards')
export class MarketplaceReward {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  user_id: string;

  @Column({ type: 'int' })
  milestone: number;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  reward_amount: number;

  @Column({ type: 'int' })
  qualifying_order_count: number;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, unknown> | null;

  @CreateDateColumn()
  created_at: Date;
}
