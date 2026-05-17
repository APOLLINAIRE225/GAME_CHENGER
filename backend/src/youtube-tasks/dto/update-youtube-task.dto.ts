import { IsInt, IsNumber, IsOptional, IsString, IsUrl, Min, MinLength } from 'class-validator';

export class UpdateYouTubeTaskDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  title?: string;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsUrl({ require_tld: false }, { message: 'Le lien YouTube doit être une URL valide' })
  youtube_url?: string;

  @IsOptional()
  @IsUrl({ require_tld: false }, { message: 'La miniature doit être une URL valide' })
  thumbnail_url?: string | null;

  @IsOptional()
  @IsNumber()
  @Min(0.01)
  reward_amount?: number;

  @IsOptional()
  @IsString()
  verification_type?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  secret_code?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  starts_at?: string | null;

  @IsOptional()
  @IsString()
  ends_at?: string | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  max_claims?: number | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  max_attempts_per_user?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  min_seconds_before_verify?: number;
}
