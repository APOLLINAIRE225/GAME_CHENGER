import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('tournaments')
export class Tournament {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  level: string;  // V1 | V2 | V3 | V4

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  mise: number;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  prize: number;

  @Column({ default: 'waiting' })
  status: string;  // waiting | playing | finished

  @Column({ type: 'uuid', nullable: true })
  winner_id: string;

  @Column({ default: 0 })
  player_count: number;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
