import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AdjustStockDto } from './dto/adjust-stock.dto';

@Injectable()
export class StockService {
  constructor(private readonly prisma: PrismaService) {}

  balances(organizationId: string, siteId?: string) {
    return this.prisma.inventoryBalance.findMany({
      where: { organizationId, ...(siteId ? { siteId } : {}) },
      include: { product: true, site: true },
      orderBy: { updatedAt: 'desc' },
    });
  }

  movements(organizationId: string, siteId?: string) {
    return this.prisma.stockMovement.findMany({
      where: { organizationId, ...(siteId ? { siteId } : {}) },
      include: { product: true, site: true },
      orderBy: { occurredAt: 'desc' },
      take: 200,
    });
  }

  async adjust(organizationId: string, dto: AdjustStockDto, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const balance = await tx.inventoryBalance.findFirst({
        where: { organizationId, siteId: dto.siteId, productId: dto.productId },
      });
      if (!balance) throw new NotFoundException('Stock introuvable pour ce produit et cet établissement.');

      const changed = dto.quantityDelta > 0
        ? await tx.inventoryBalance.updateMany({
            where: { organizationId, siteId: dto.siteId, productId: dto.productId },
            data: { quantity: { increment: dto.quantityDelta } },
          })
        : await tx.inventoryBalance.updateMany({
            where: {
              organizationId, siteId: dto.siteId, productId: dto.productId,
              quantity: { gte: Math.abs(dto.quantityDelta) },
            },
            data: { quantity: { decrement: Math.abs(dto.quantityDelta) } },
          });
      if (changed.count !== 1) throw new BadRequestException('Stock insuffisant : ajustement refusé.');

      return tx.stockMovement.create({
        data: {
          organizationId, siteId: dto.siteId, productId: dto.productId,
          type: dto.quantityDelta > 0 ? 'ADJUSTMENT_IN' : 'ADJUSTMENT_OUT',
          quantity: dto.quantityDelta, reason: dto.reason, reference: dto.reference, createdById: userId,
        },
      });
    }, { isolationLevel: 'Serializable' });
  }
}
