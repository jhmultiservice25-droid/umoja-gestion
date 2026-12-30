import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(organizationId: string, siteId?: string) {
    return this.prisma.product.findMany({
      where: { organizationId, isActive: true },
      include: { balances: siteId ? { where: { siteId } } : true },
      orderBy: { name: 'asc' },
    });
  }

  async create(organizationId: string, dto: CreateProductDto, userId: string) {
    const site = await this.prisma.site.findFirst({ where: { id: dto.siteId, organizationId, isActive: true } });
    if (!site) throw new NotFoundException('Établissement introuvable pour cette organisation.');
    const duplicate = await this.prisma.product.findFirst({ where: { organizationId, sku: dto.sku } });
    if (duplicate) throw new ConflictException('Cette référence produit existe déjà.');
    return this.prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          organizationId, sku: dto.sku, barcode: dto.barcode, name: dto.name,
          description: dto.description, unit: dto.unit ?? 'unité',
          purchasePrice: dto.purchasePrice, sellingPrice: dto.sellingPrice,
        },
      });
      const quantity = dto.openingQuantity ?? 0;
      await tx.inventoryBalance.create({ data: { organizationId, siteId: dto.siteId, productId: product.id, quantity } });
      if (quantity > 0) {
        await tx.stockMovement.create({
          data: { organizationId, siteId: dto.siteId, productId: product.id, type: 'OPENING', quantity, unitCost: dto.purchasePrice, reason: 'Stock initial à la création du produit', createdById: userId },
        });
      }
      return product;
    });
  }
}
