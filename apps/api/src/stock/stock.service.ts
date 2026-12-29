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

  async adjust(organizationId: string, dto: AdjustStockDto) {
    return this.prisma.$transaction(async (tx) => {
      const balance = await tx.inventoryBalance.findFirst({
        where: { organizationId, siteId: dto.siteId, productId: dto.productId },
      });
      if (!balance) throw new NotFoundException('Stock introuvable pour ce produit et cet établissement.');
      const next = Number(balance.quantity) + dto.quantityDelta;
      if (next < 0) throw new BadRequestException('Stock insuffisant : ajustement refusé.');
      await tx.inventoryBalance.update({ where: { id: balance.id }, data: { quantity: next } });
      return tx.stockMovement.create({
        data: {
          organizationId, siteId: dto.siteId, productId: dto.productId,
          type: dto.quantityDelta > 0 ? 'ADJUSTMENT_IN' : 'ADJUSTMENT_OUT',
          quantity: dto.quantityDelta, reason: dto.reason, reference: dto.reference,
        },
      });
    });
  }
}
