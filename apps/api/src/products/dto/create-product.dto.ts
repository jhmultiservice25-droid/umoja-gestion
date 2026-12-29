import { IsNumber, IsOptional, IsString, IsUUID, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateProductDto {
  @IsUUID() siteId!: string;
  @IsString() sku!: string;
  @IsOptional() @IsString() barcode?: string;
  @IsString() name!: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() unit?: string;
  @Type(() => Number) @IsNumber() @Min(0) purchasePrice!: number;
  @Type(() => Number) @IsNumber() @Min(0) sellingPrice!: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) openingQuantity?: number;
}
