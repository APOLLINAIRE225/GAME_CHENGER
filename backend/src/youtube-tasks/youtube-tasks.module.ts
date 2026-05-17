import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { Profile } from '../entities/profile.entity';
import { YouTubeTask } from '../entities/youtube-task.entity';
import { YouTubeTaskClaim } from '../entities/youtube-task-claim.entity';
import { WalletModule } from '../wallet/wallet.module';
import { YouTubeTasksController } from './youtube-tasks.controller';
import { YouTubeTasksSchemaService } from './youtube-tasks-schema.service';
import { YouTubeTasksService } from './youtube-tasks.service';

@Module({
  imports: [
    ConfigModule,
    AuthModule,
    WalletModule,
    TypeOrmModule.forFeature([YouTubeTask, YouTubeTaskClaim, Profile]),
  ],
  controllers: [YouTubeTasksController],
  providers: [YouTubeTasksService, YouTubeTasksSchemaService],
  exports: [YouTubeTasksService],
})
export class YouTubeTasksModule {}
