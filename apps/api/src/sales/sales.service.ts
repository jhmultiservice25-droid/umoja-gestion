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
      include: { items: true }, orderBy: { createdAt: 'desc' }, take: 100,
    });
  }

  async create(organizationId: string, dto: CreateSaleDto) {
    return this.prisma.$transaction(async (tx) => {
      const site = await tx.site.findFirst({ where: { id: dto.siteId, organizationId, isActive: true } });
      if (!site) throw new NotFoundException('Établissement introuvable.');
      const session = await tx.cashSession.findFirst({
        where: { id: dto.cashSessionId, organizationId, siteId: dto.siteId, status: 'OPEN' },
      });
      if (!session) throw new BadRequestException('Aucune session de caisse ouverte correspondante.');

      const lines: Array<{ productId: string; productName: string; quantity: number; unitPrice: number; lineTotal: number }> = [];
      for (const item of dto.items) {
        const product = await tx.product.findFirst({ where: { id: item.productId, organizationId, isActive: true } });
        if (!product) throw new NotFoundException(`Produit introuvable : ${item.productId}`);
        const balance = await tx.inventoryBalance.findFirst({ where: { organizationId, siteId: dto.siteId, productId: product.id } });
        if (!balance || Number(balance.quantity) < item.quantity) throw new BadRequestException(`Stock insuffisant pour ${product.name}.`);
        const unitPrice = Number(product.sellingPrice);
        lines.push({ productId: product.id, productName: product.name, quantity: item.quantity, unitPrice, lineTotal: Math.round(unitPrice * item.quantity * 100) / 100 });
      }

      const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
      const discount = dto.discountAmount ?? 0;
      const total = Math.round((subtotal - discount) * 100) / 100;
      if (discount > subtotal) throw new BadRequestException('La remise dépasse le sous-total.');
      if (dto.amountPaid < total) throw new BadRequestException('Montant payé insuffisant.');
      const receiptNumber = `UG-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}-${randomUUID().slice(0, 8).toUpperCase()}`;

      const sale = await tx.sale.create({
        data: {
          organizationId, siteId: dto.siteId, cashSessionId: dto.cashSessionId, receiptNumber,
          subtotal, discountAmount: discount, total, paymentMethod: dto.paymentMethod,
          amountPaid: dto.amountPaid, changeAmount: Math.round((dto.amountPaid - total) * 100) / 100,
          items: { create: lines.map((line) => ({ organizationId, ...line })) },
        },
        include: { items: true },
      });

      for (const line of lines) {
        const balance = await tx.inventoryBalance.findFirstOrThrow({ where: { organizationId, siteId: dto.siteId, productId: line.productId } });
        await tx.inventoryBalance.update({ where: { id: balance.id }, data: { quantity: { decrement: line.quantity } } });
        await tx.stockMovement.create({
          data: { organizationId, siteId: dto.siteId, productId: line.productId, type: 'SALE',
            quantity: -line.quantity, unitCost: line.unitPrice, reference: receiptNumber,
            reason: 'Sortie automatique liée à une vente' },
        });
      }
      return sale;
    }, { isolationLevel: 'Serializable' });
  }
}
