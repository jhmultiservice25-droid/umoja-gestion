import { IsNumber, IsOptional, IsString, IsUUID, NotEquals } from 'class-validator';
import { Type } from 'class-transformer';

export class AdjustStockDto {
  @IsUUID() siteId!: string;
  @IsUUID() productId!: string;
  @Type(() => Number) @IsNumber() @NotEquals(0) quantityDelta!: number;
  @IsString() reason!: string;
  @IsOptional() @IsString() reference?: string;
}
