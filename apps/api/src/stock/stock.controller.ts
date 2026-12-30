import { Body, Controller, Get, Post, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { AuthenticatedRequest } from '../auth/auth.types';
import { AdjustStockDto } from './dto/adjust-stock.dto';
import { StockService } from './stock.service';

@Controller('stock')
@UseGuards(AuthGuard, RolesGuard)
export class StockController {
  constructor(private readonly stock: StockService) {}
  @Get('balances')
  balances(@Req() request: AuthenticatedRequest, @Query('siteId') siteId?: string) {
    return this.stock.balances(request.auth.organizationId, siteId);
  }
  @Get('movements')
  movements(@Req() request: AuthenticatedRequest, @Query('siteId') siteId?: string) {
    return this.stock.movements(request.auth.organizationId, siteId);
  }
  @Post('adjustments')
  @Roles('OWNER', 'ADMIN', 'MANAGER', 'STOCK_MANAGER')
  adjust(@Req() request: AuthenticatedRequest, @Body() dto: AdjustStockDto) {
    return this.stock.adjust(request.auth.organizationId, dto, request.auth.userId);
  }
}
