import { Entity, PrimaryGeneratedColumn, Column, UpdateDateColumn, CreateDateColumn } from 'typeorm';

@Entity('spin_wheel_states')
export class SpinWheelState {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', unique: true })
  user_id: string;

  @Column({ type: 'int', default: 0 })
  xp: number;

  @Column({ type: 'int', default: 0 })
  vip_level: number;

  @Column({ type: 'int', default: 0 })
  spins_available: number;

  @Column({ type: 'int', default: 0 })
  streak_count: number;

  @Column({ type: 'int', default: 0 })
  total_spins: number;

  @Column({ type: 'timestamptz', nullable: true })
  free_spin_available_at: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  last_spin_at: Date | null;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
