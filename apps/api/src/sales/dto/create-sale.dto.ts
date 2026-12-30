import { ArrayMaxSize, ArrayMinSize, IsArray, IsEnum, IsNumber, IsOptional, IsUUID, Min, Max, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

const MAX_MONEY = 99999999999999;
const MAX_QUANTITY = 99999999999999;

class SaleLineDto {
  @IsUUID() productId!: string;
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 4 }) @Min(0.0001) @Max(MAX_QUANTITY) quantity!: number;
}

export class CreateSaleDto {
  @IsUUID() siteId!: string;
  @IsUUID() cashSessionId!: string;
  @IsEnum(['CASH', 'MOBILE_MONEY', 'CARD', 'BANK_TRANSFER']) paymentMethod!: 'CASH' | 'MOBILE_MONEY' | 'CARD' | 'BANK_TRANSFER';
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(MAX_MONEY) amountPaid!: number;
  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(MAX_MONEY) discountAmount?: number;
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(100) @ValidateNested({ each: true }) @Type(() => SaleLineDto) items!: SaleLineDto[];
}
