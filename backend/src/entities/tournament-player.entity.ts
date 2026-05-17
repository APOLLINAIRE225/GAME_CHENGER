import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('tournament_players')
export class TournamentPlayer {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  tournament_id: string;

  @Column({ type: 'uuid' })
  user_id: string;

  @Column()
  username: string;

  @Column({ default: 0 })
  score: number;

  @Column({ default: 0 })
  rank: number;

  @CreateDateColumn()
  joined_at: Date;
}
