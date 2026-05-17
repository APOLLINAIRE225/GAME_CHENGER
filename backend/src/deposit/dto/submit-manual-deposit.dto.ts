import { IsOptional, IsString, Matches } from 'class-validator';

export class SubmitManualDepositDto {
  @IsOptional()
  @IsString()
  @Matches(/^\+?[0-9]{8,15}$/, { message: 'Numéro payeur invalide' })
  payer_phone?: string;

  @IsOptional()
  @IsString()
  transaction_code?: string;
}
