import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { verifyAccessToken } from './token';
import { AuthenticatedRequest } from './auth.types';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest & { headers: Record<string, string | undefined> }>();
    const authorization = request.headers.authorization;
    if (!authorization?.startsWith('Bearer ')) throw new UnauthorizedException('Authentification requise.');
    const payload = verifyAccessToken(authorization.slice(7));
    if (!payload) throw new UnauthorizedException('Session invalide ou expirée.');
    const user = await this.prisma.user.findFirst({
      where: { id: payload.sub, isActive: true, tokenVersion: payload.ver },
      select: { id: true, email: true, memberships: { where: { isActive: true, organization: { isActive: true } }, select: { organizationId: true, role: true } } },
    });
    if (!user || user.memberships.length === 0) throw new UnauthorizedException('Compte inactif ou sans organisation active.');
    const requestedOrganization = request.headers['x-organization-id'];
    const membership = requestedOrganization
      ? user.memberships.find((item) => item.organizationId === requestedOrganization)
      : user.memberships.length === 1 ? user.memberships[0] : undefined;
    if (!membership) throw new UnauthorizedException('Organisation active invalide ou non précisée.');
    request.auth = { userId: user.id, email: user.email, organizationId: membership.organizationId, role: membership.role };
    return true;
  }
}
