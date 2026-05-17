import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Profile } from './profile.entity';

@Entity('deposits')
export class Deposit {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  user_id: string;

  @ManyToOne(() => Profile)
  @JoinColumn({ name: 'user_id' })
  profile: Profile;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  amount: number;

  @Column({ default: 'manual' })
  provider: string;

  @Column({ nullable: true, unique: true })
  reference: string;

  @Column()
  method: string;

  @Column({ nullable: true })
  channel: string;

  @Column({ default: 'XOF' })
  currency: string;

  @Column({ nullable: true })
  transaction_ref: string;

  @Column({ nullable: true })
  payer_phone: string;

  @Column({ nullable: true })
  recipient_phone: string;

  @Column({ nullable: true })
  recipient_name: string;

  @Column({ nullable: true })
  transaction_code: string;

  @Column({ nullable: true, unique: true })
  cinetpay_transaction_id: string;

  @Column({ nullable: true })
  cinetpay_payment_token: string;

  @Column({ nullable: true })
  cinetpay_payment_url: string;

  @Column({ nullable: true })
  cinetpay_status: string;

  @Column({ nullable: true })
  cinetpay_payment_method: string;

  @Column({ nullable: true })
  tier: string;

  @Column({ default: 'pending' })
  status: string;

  @Column({ nullable: true })
  admin_note: string;

  @Column({ type: 'timestamp', nullable: true })
  expires_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  submitted_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  approved_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  rejected_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  cancelled_at: Date;

  @Column({ nullable: true })
  approved_by: string;

  @Column({ nullable: true })
  rejection_reason: string;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
