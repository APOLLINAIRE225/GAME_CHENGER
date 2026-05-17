import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RouteMagicResult } from '../entities/route-magic-result.entity';
import { RouteMagicController } from './route-magic.controller';
import { RouteMagicService } from './route-magic.service';

@Module({
  imports: [TypeOrmModule.forFeature([RouteMagicResult])],
  providers: [RouteMagicService],
  controllers: [RouteMagicController],
})
export class RouteMagicModule {}
