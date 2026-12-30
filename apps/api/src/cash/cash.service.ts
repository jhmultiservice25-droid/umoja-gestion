import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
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
    return this.prisma.$transaction(async (tx) => {
      // Serialize cash opening attempts for this organization/site pair.
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${organizationId}), hashtext(${dto.siteId}))`;
      const site = await tx.site.findFirst({ where: { id: dto.siteId, organizationId, isActive: true } });
      if (!site) throw new NotFoundException('Établissement introuvable.');
      const existing = await tx.cashSession.findFirst({
        where: { organizationId, siteId: dto.siteId, status: 'OPEN' },
      });
      if (existing) throw new BadRequestException('Une session de caisse est déjà ouverte pour cet établissement.');
      return tx.cashSession.create({
        data: { organizationId, siteId: dto.siteId, openedById: userId, openingAmount: dto.openingAmount },
      });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  async close(organizationId: string, dto: CloseCashDto, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const session = await tx.cashSession.findFirst({
        where: { id: dto.sessionId, organizationId, status: 'OPEN' },
      });
      if (!session) throw new NotFoundException('Session de caisse ouverte introuvable.');
      const cashSales = await tx.sale.aggregate({
        where: { organizationId, cashSessionId: session.id, status: 'COMPLETED', paymentMethod: 'CASH' },
        _sum: { total: true },
      });
      const expected = Number(session.openingAmount) + Number(cashSales._sum.total ?? 0);
      const variance = dto.countedAmount - expected;
      const updated = await tx.cashSession.updateMany({
        where: { id: session.id, organizationId, status: 'OPEN' },
        data: {
          status: Math.abs(variance) > 0.009 ? 'REVIEW_REQUIRED' : 'CLOSED',
          closedById: userId,
          expectedAmount: expected,
          countedAmount: dto.countedAmount,
          varianceAmount: variance,
          closedAt: new Date(),
        },
      });
      if (updated.count !== 1) throw new BadRequestException('Cette session a déjà été clôturée.');
      return tx.cashSession.findFirstOrThrow({ where: { id: session.id, organizationId } });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }
}
