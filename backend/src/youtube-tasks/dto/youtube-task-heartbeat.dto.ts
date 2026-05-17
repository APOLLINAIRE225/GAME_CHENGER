import { IsObject, IsString, MinLength } from 'class-validator';

export class YouTubeTaskHeartbeatDto {
  @IsString()
  @MinLength(8)
  open_token: string;

  @IsObject()
  behavior: Record<string, unknown>;
}
