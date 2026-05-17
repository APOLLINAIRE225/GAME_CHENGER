import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Profile } from './profile.entity';

@Entity('withdrawals')
export class Withdrawal {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  user_id: string;

  @ManyToOne(() => Profile)
  @JoinColumn({ name: 'user_id' })
  profile: Profile;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  amount: number;

  @Column()
  method: string;

  @Column()
  payout_number: string;

  @Column({ default: 'pending' })
  status: string;

  @Column({ nullable: true })
  admin_note: string;

  @Column({ nullable: true })
  transaction_ref: string;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
