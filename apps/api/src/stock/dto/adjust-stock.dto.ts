import { IsNumber, IsOptional, IsString, IsUUID, NotEquals, Max, Min, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';

const MAX_DECIMAL = 99999999999999;

export class AdjustStockDto {
  @IsUUID() siteId!: string;
  @IsUUID() productId!: string;
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 4 }) @NotEquals(0) @Min(-MAX_DECIMAL) @Max(MAX_DECIMAL) quantityDelta!: number;
  @IsString() @MaxLength(500) reason!: string;
  @IsOptional() @IsString() @MaxLength(128) reference?: string;
}
