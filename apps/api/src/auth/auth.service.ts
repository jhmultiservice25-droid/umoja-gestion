import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { hashPassword, verifyPassword } from './password';
import { signAccessToken } from './token';

const DUMMY_PASSWORD_HASH = 'scrypt$16384$8$1$dW1vamEtYXV0aC1kdW1teSE$xprr9_U3ur3LF2HTrEOv2WIBzj_4yzZLtmRMiG3iDHR93Jls59d34GFNt33QZ-o58E2vEKB4BEAa0BLx0KIlRA';

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) throw new ConflictException('Cette adresse email est déjà utilisée.');
    const slug = dto.organizationSlug.trim().toLowerCase();
    const existingOrganization = await this.prisma.organization.findUnique({ where: { slug }, select: { id: true } });
    if (existingOrganization) throw new ConflictException('Cet identifiant d’organisation est déjà utilisé.');
    const passwordHash = await hashPassword(dto.password);
    const result = await this.prisma.$transaction(async (tx) => {
      const organization = await tx.organization.create({ data: { name: dto.organizationName.trim(), slug } });
      const user = await tx.user.create({ data: { email, passwordHash, displayName: dto.displayName.trim(), memberships: { create: { organizationId: organization.id, role: 'OWNER' } } } });
      return { user, organization };
    });
    return { accessToken: signAccessToken(result.user.id, result.user.tokenVersion), tokenType: 'Bearer', expiresIn: 900,
      user: { id: result.user.id, email: result.user.email, displayName: result.user.displayName },
      organizations: [{ id: result.organization.id, name: result.organization.name, slug: result.organization.slug, role: 'OWNER' }] };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email.trim().toLowerCase() } });
    const valid = await verifyPassword(dto.password, user?.passwordHash ?? DUMMY_PASSWORD_HASH);
    if (!user || !valid || !user.isActive) throw new UnauthorizedException('Identifiants incorrects.');
    const memberships = await this.prisma.membership.findMany({
      where: { userId: user.id, isActive: true, organization: { isActive: true } },
      select: { role: true, organization: { select: { id: true, name: true, slug: true } } },
    });
    if (!memberships.length) throw new UnauthorizedException('Aucune organisation active associée à ce compte.');
    return { accessToken: signAccessToken(user.id, user.tokenVersion), tokenType: 'Bearer', expiresIn: 900,
      user: { id: user.id, email: user.email, displayName: user.displayName },
      organizations: memberships.map((item) => ({ ...item.organization, role: item.role })) };
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { id: true, email: true, displayName: true } });
    return { user };
  }

  async logout(userId: string) {
    await this.prisma.user.update({ where: { id: userId }, data: { tokenVersion: { increment: 1 } } });
    return { message: 'Session révoquée. Reconnectez-vous pour continuer.' };
  }
}
