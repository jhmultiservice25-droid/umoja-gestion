import { Body, Controller, Get, Headers, Post, Query } from '@nestjs/common';
import { requireOrganizationId } from '../common/tenant';
import { CreateSaleDto } from './dto/create-sale.dto';
import { SalesService } from './sales.service';

@Controller('sales')
export class SalesController {
  constructor(private readonly sales: SalesService) {}
  @Get()
  list(@Headers('x-organization-id') org?: string, @Query('siteId') siteId?: string) {
    return this.sales.list(requireOrganizationId(org), siteId);
  }
  @Post()
  create(@Headers('x-organization-id') org: string | undefined, @Body() dto: CreateSaleDto) {
    return this.sales.create(requireOrganizationId(org), dto);
  }
}
