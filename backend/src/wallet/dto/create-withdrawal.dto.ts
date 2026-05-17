import { IsIn, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateWithdrawalDto {
  @IsNumber()
  @Min(100)
  amount: number;

  @IsString()
  @IsIn(['mtn', 'moov', 'orange'])
  method: string;

  @IsString()
  payout_number: string;

  @IsOptional()
  @IsString()
  note?: string;
}
