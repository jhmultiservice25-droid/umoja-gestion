import { Body, Controller, Get, Post, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { AuthenticatedRequest } from '../auth/auth.types';
import { CreateSaleDto } from './dto/create-sale.dto';
import { SalesService } from './sales.service';

@Controller('sales')
@UseGuards(AuthGuard, RolesGuard)
export class SalesController {
  constructor(private readonly sales: SalesService) {}
  @Get()
  list(@Req() request: AuthenticatedRequest, @Query('siteId') siteId?: string) {
    return this.sales.list(request.auth.organizationId, siteId);
  }
  @Post()
  @Roles('OWNER', 'ADMIN', 'MANAGER', 'CASHIER')
  create(@Req() request: AuthenticatedRequest, @Body() dto: CreateSaleDto) {
    return this.sales.create(request.auth.organizationId, dto, request.auth.userId);
  }
}
