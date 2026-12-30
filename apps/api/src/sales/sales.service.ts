import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSaleDto } from './dto/create-sale.dto';

@Injectable()
export class SalesService {
  constructor(private readonly prisma: PrismaService) {}

  list(organizationId: string, siteId?: string) {
    return this.prisma.sale.findMany({
      where: { organizationId, ...(siteId ? { siteId } : {}) },
      include: { items: true },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async create(organizationId: string, dto: CreateSaleDto, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const site = await tx.site.findFirst({ where: { id: dto.siteId, organizationId, isActive: true } });
      if (!site) throw new NotFoundException('Établissement introuvable.');

      const session = await tx.cashSession.findFirst({
        where: { id: dto.cashSessionId, organizationId, siteId: dto.siteId, status: 'OPEN' },
      });
      if (!session) throw new BadRequestException('Aucune session de caisse ouverte correspondante.');

      // Merge duplicate product lines before checking availability to prevent overselling.
      const quantities = new Map<string, number>();
      for (const item of dto.items) {
        quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);
      }

      const lines: Array<{
        productId: string; productName: string; quantity: number;
        unitPrice: number; unitCost: number; lineTotal: number;
      }> = [];

      for (const [productId, quantity] of quantities) {
        const product = await tx.product.findFirst({ where: { id: productId, organizationId, isActive: true } });
        if (!product) throw new NotFoundException(`Produit introuvable : ${productId}`);

        const balance = await tx.inventoryBalance.findFirst({
          where: { organizationId, siteId: dto.siteId, productId },
        });
        if (!balance || Number(balance.quantity) < quantity) {
          throw new BadRequestException(`Stock insuffisant pour ${product.name}.`);
        }

        const unitPrice = Number(product.sellingPrice);
        const unitCost = Number(product.purchasePrice);
        lines.push({
          productId, productName: product.name, quantity, unitPrice, unitCost,
          lineTotal: Math.round(unitPrice * quantity * 100) / 100,
        });
      }

      const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
      const discount = dto.discountAmount ?? 0;
      if (discount > subtotal) throw new BadRequestException('La remise dépasse le sous-total.');
      const total = Math.round((subtotal - discount) * 100) / 100;
      if (dto.amountPaid < total) throw new BadRequestException('Montant payé insuffisant.');

      const receiptNumber = `UG-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}-${randomUUID().slice(0, 8).toUpperCase()}`;
      const sale = await tx.sale.create({
        data: {
          organizationId,
          siteId: dto.siteId,
          cashSessionId: dto.cashSessionId,
          receiptNumber,
          subtotal,
          discountAmount: discount,
          total,
          paymentMethod: dto.paymentMethod,
          createdById: userId,
          amountPaid: dto.amountPaid,
          changeAmount: Math.round((dto.amountPaid - total) * 100) / 100,
          items: {
            create: lines.map(({ unitCost: _unitCost, ...line }) => ({ organizationId, ...line })),
          },
        },
        include: { items: true },
      });

      for (const line of lines) {
        const changed = await tx.inventoryBalance.updateMany({
          where: {
            organizationId, siteId: dto.siteId, productId: line.productId,
            quantity: { gte: line.quantity },
          },
          data: { quantity: { decrement: line.quantity } },
        });
        if (changed.count !== 1) {
          throw new BadRequestException(`Stock devenu insuffisant pour ${line.productName}; vente annulée.`);
        }
        await tx.stockMovement.create({
          data: {
            organizationId, siteId: dto.siteId, productId: line.productId,
            type: 'SALE', quantity: -line.quantity, unitCost: line.unitCost,
            reference: receiptNumber, reason: 'Sortie automatique liée à une vente', createdById: userId,
          },
        });
      }
      return sale;
    }, { isolationLevel: 'Serializable' });
  }
}
