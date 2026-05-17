import { IsOptional, IsString, MaxLength } from 'class-validator';

export class RevokeYouTubeTaskClaimDto {
  @IsOptional()
  @IsString()
  @MaxLength(255)
  reason?: string;
}
