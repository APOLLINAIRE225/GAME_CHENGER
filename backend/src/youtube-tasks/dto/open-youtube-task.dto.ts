import { IsObject, IsOptional, IsString } from 'class-validator';

export class OpenYouTubeTaskDto {
  @IsObject()
  device: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  network?: Record<string, unknown>;

  @IsOptional()
  @IsString()
  install_referrer?: string;
}
