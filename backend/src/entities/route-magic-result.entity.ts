import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Profile } from './profile.entity';

@Entity('route_magic_results')
export class RouteMagicResult {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  user_id: string;

  @ManyToOne(() => Profile)
  @JoinColumn({ name: 'user_id' })
  profile: Profile;

  @Column({ default: 'route_magic' })
  game: string;

  @Column({ default: 0 })
  score: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  time: number;

  @Column({ default: 1 })
  level: number;

  @Column({ default: false })
  won: boolean;

  @CreateDateColumn()
  created_at: Date;
}
