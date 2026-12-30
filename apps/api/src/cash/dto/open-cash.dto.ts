import { IsNumber, IsUUID, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

export class OpenCashDto {
  @IsUUID() siteId!: string;
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(99999999999999) openingAmount!: number;
}
