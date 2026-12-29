import { Body, Controller, Get, Headers, Post, Query } from '@nestjs/common';
import { requireOrganizationId } from '../common/tenant';
import { CreateProductDto } from './dto/create-product.dto';
import { ProductsService } from './products.service';

@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  list(@Headers('x-organization-id') org?: string, @Query('siteId') siteId?: string) {
    return this.products.list(requireOrganizationId(org), siteId);
  }

  @Post()
  create(@Headers('x-organization-id') org: string | undefined, @Body() dto: CreateProductDto) {
    return this.products.create(requireOrganizationId(org), dto);
  }
}
