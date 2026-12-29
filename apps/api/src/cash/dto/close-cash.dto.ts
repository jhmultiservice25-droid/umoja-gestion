import { IsNumber, IsUUID, Min } from 'class-validator';
import { Type } from 'class-transformer';
export class CloseCashDto {
  @IsUUID() sessionId!: string;
  @IsUUID() closedById!: string;
  @Type(() => Number) @IsNumber() @Min(0) countedAmount!: number;
}
