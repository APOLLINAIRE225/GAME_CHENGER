import { IsEnum, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export enum DepositMethod {
  MTN    = 'mtn',
  MOOV   = 'moov',
  ORANGE = 'orange',
  CINETPAY = 'cinetpay',
}

export enum DepositProvider {
  MANUAL = 'manual',
  CINETPAY = 'cinetpay',
}

export class CreateDepositDto {
  @IsNumber()
  @Min(500)
  amount: number;

  @IsEnum(DepositMethod)
  method: DepositMethod;

  @IsOptional()
  @IsString()
  transaction_ref?: string;

  @IsOptional()
  @IsString()
  tier?: string;

  @IsOptional()
  @IsEnum(DepositProvider)
  provider?: DepositProvider;
}
