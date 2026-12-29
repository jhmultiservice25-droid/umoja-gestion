import { ArrayMinSize, IsArray, IsEnum, IsNumber, IsOptional, IsUUID, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

class SaleLineDto {
  @IsUUID() productId!: string;
  @Type(() => Number) @IsNumber() @Min(0.0001) quantity!: number;
}

export class CreateSaleDto {
  @IsUUID() siteId!: string;
  @IsUUID() cashSessionId!: string;
  @IsEnum(['CASH', 'MOBILE_MONEY', 'CARD', 'BANK_TRANSFER']) paymentMethod!: 'CASH' | 'MOBILE_MONEY' | 'CARD' | 'BANK_TRANSFER';
  @Type(() => Number) @IsNumber() @Min(0) amountPaid!: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) discountAmount?: number;
  @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => SaleLineDto) items!: SaleLineDto[];
}
