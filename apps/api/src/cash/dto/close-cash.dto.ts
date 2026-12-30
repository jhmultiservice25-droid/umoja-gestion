import { IsNumber, IsUUID, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

export class CloseCashDto {
  @IsUUID() sessionId!: string;
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(99999999999999) countedAmount!: number;
}
