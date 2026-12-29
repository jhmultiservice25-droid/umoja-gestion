import { IsNumber, IsUUID, Min } from 'class-validator';
import { Type } from 'class-transformer';
export class OpenCashDto {
  @IsUUID() siteId!: string;
  @Type(() => Number) @IsNumber() @Min(0) openingAmount!: number;
  @IsUUID() openedById!: string;
}
