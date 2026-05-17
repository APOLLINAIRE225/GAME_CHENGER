import { IsObject, IsOptional, IsString, MinLength } from 'class-validator';

export class VerifyYouTubeTaskDto {
  @IsString()
  @MinLength(1)
  code: string;

  @IsString()
  @MinLength(8)
  open_token: string;

  @IsObject()
  device: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  behavior?: Record<string, unknown>;
}
