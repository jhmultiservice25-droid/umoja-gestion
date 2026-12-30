import { Body, Controller, Get, Post, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { AuthenticatedRequest } from '../auth/auth.types';
import { CreateProductDto } from './dto/create-product.dto';
import { ProductsService } from './products.service';

@Controller('products')
@UseGuards(AuthGuard, RolesGuard)
export class ProductsController {
  constructor(private readonly products: ProductsService) {}
  @Get()
  list(@Req() request: AuthenticatedRequest, @Query('siteId') siteId?: string) {
    return this.products.list(request.auth.organizationId, siteId);
  }
  @Post()
  @Roles('OWNER', 'ADMIN', 'MANAGER')
  create(@Req() request: AuthenticatedRequest, @Body() dto: CreateProductDto) {
    return this.products.create(request.auth.organizationId, dto, request.auth.userId);
  }
}
