import { Body, Controller, Get, Headers, Post, Query } from '@nestjs/common';
import { requireOrganizationId } from '../common/tenant';
import { AdjustStockDto } from './dto/adjust-stock.dto';
import { StockService } from './stock.service';

@Controller('stock')
export class StockController {
  constructor(private readonly stock: StockService) {}
  @Get('balances')
  balances(@Headers('x-organization-id') org?: string, @Query('siteId') siteId?: string) {
    return this.stock.balances(requireOrganizationId(org), siteId);
  }
  @Get('movements')
  movements(@Headers('x-organization-id') org?: string, @Query('siteId') siteId?: string) {
    return this.stock.movements(requireOrganizationId(org), siteId);
  }
  @Post('adjustments')
  adjust(@Headers('x-organization-id') org: string | undefined, @Body() dto: AdjustStockDto) {
    return this.stock.adjust(requireOrganizationId(org), dto);
  }
}
