import { IsNumber, IsOptional, IsString, IsUUID, Min, Max, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';

const MAX_DECIMAL = 99999999999999;

export class CreateProductDto {
  @IsUUID() siteId!: string;
  @IsString() @MaxLength(64) sku!: string;
  @IsOptional() @IsString() @MaxLength(64) barcode?: string;
  @IsString() @MaxLength(160) name!: string;
  @IsOptional() @IsString() @MaxLength(2000) description?: string;
  @IsOptional() @IsString() @MaxLength(24) unit?: string;
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 4 }) @Min(0) @Max(MAX_DECIMAL) purchasePrice!: number;
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 4 }) @Min(0) @Max(MAX_DECIMAL) sellingPrice!: number;
  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 4 }) @Min(0) @Max(MAX_DECIMAL) openingQuantity?: number;
}
