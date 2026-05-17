import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('marketplace_orders')
export class MarketplaceOrder {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  user_id: string;

  @Column({ type: 'varchar', length: 120 })
  store_slug: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  heartbeat_order_id: string | null;

  @Column({ type: 'varchar', length: 120 })
  heartbeat_order_number: string;

  @Column({ type: 'varchar', length: 40, default: 'pending' })
  status: 'pending' | 'confirmed' | 'rejected' | 'delivered';

  @Column({ type: 'varchar', length: 3, default: 'XOF' })
  currency: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  total: number;

  @Column({ type: 'varchar', length: 20 })
  payment_method: 'wallet' | 'external';

  @Column({ type: 'varchar', length: 150, nullable: true })
  customer_name: string | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  customer_phone: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  customer_email: string | null;

  @Column({ type: 'jsonb', nullable: true })
  items: Array<Record<string, unknown>> | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'text', nullable: true })
  staff_notes: string | null;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, unknown> | null;

  @Column({ type: 'timestamptz', nullable: true })
  heartbeat_created_at: Date | null;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
