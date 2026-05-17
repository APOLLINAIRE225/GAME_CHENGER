import { IsBoolean, IsIn, IsNumber, Max, Min } from 'class-validator';

export class CreateRouteMagicResultDto {
  @IsIn(['route_magic'])
  game: 'route_magic';

  @IsNumber()
  @Min(0)
  @Max(999999)
  score: number;

  @IsNumber()
  @Min(0)
  @Max(9999)
  time: number;

  @IsNumber()
  @Min(1)
  @Max(3)
  level: number;

  @IsBoolean()
  won: boolean;
}
