import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { OpenCashDto } from './dto/open-cash.dto';
import { CloseCashDto } from './dto/close-cash.dto';

@Injectable()
export class CashService {
  constructor(private readonly prisma: PrismaService) {}
  sessions(organizationId: string, siteId?: string) {
    return this.prisma.cashSession.findMany({
      where: { organizationId, ...(siteId ? { siteId } : {}) }, orderBy: { openedAt: 'desc' }, take: 50,
    });
  }
  async open(organizationId: string, dto: OpenCashDto, userId: string) {
    const site = await this.prisma.site.findFirst({ where: { id: dto.siteId, organizationId, isActive: true } });
    if (!site) throw new NotFoundException('Établissement introuvable.');
    const existing = await this.prisma.cashSession.findFirst({ where: { organizationId, siteId: dto.siteId, status: 'OPEN' } });
    if (existing) throw new BadRequestException('Une session de caisse est déjà ouverte pour cet établissement.');
    return this.prisma.cashSession.create({
      data: { organizationId, siteId: dto.siteId, openedById: userId, openingAmount: dto.openingAmount },
    });
  }
  async close(organizationId: string, dto: CloseCashDto, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const session = await tx.cashSession.findFirst({ where: { id: dto.sessionId, organizationId, status: 'OPEN' } });
      if (!session) throw new NotFoundException('Session de caisse ouverte introuvable.');
      const cashSales = await tx.sale.aggregate({
        where: { organizationId, cashSessionId: session.id, status: 'COMPLETED', paymentMethod: 'CASH' },
        _sum: { total: true },
      });
      const expected = Number(session.openingAmount) + Number(cashSales._sum.total ?? 0);
      const variance = dto.countedAmount - expected;
      return tx.cashSession.update({
        where: { id: session.id },
        data: { status: Math.abs(variance) > 0.009 ? 'REVIEW_REQUIRED' : 'CLOSED',
          closedById: userId, expectedAmount: expected, countedAmount: dto.countedAmount,
          varianceAmount: variance, closedAt: new Date() },
      });
    });
  }
}
