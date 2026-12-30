import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HttpException, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from './auth.guard';
import { PrismaService } from '../prisma/prisma.service';
import { hashPassword, verifyPassword } from './password';
import { signAccessToken, verifyAccessToken } from './token';
import { AuthRateLimitGuard } from './auth-rate-limit.guard';

process.env.JWT_ACCESS_SECRET = 'unit-test-secret-that-is-longer-than-32-characters';

test('password hashes verify only the original password', async () => {
  const encoded = await hashPassword('correct horse battery staple');
  assert.equal(await verifyPassword('correct horse battery staple', encoded), true);
  assert.equal(await verifyPassword('wrong password', encoded), false);
  assert.equal(await verifyPassword('wrong-format', 'not-a-scrypt-hash'), false);
});

test('access tokens reject tampering and malformed values', () => {
  const token = signAccessToken('00000000-0000-4000-8000-000000000001', 0);
  const payload = verifyAccessToken(token);
  assert.equal(payload?.sub, '00000000-0000-4000-8000-000000000001');
  assert.equal(verifyAccessToken(token + 'tampered'), null);
  assert.equal(verifyAccessToken('not-a-token'), null);
});

function requestContext(ip: string, path: string): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => ({ ip, route: { path } }),
    }),
  } as unknown as ExecutionContext;
}

test('login rate limit rejects attempts after the configured threshold', () => {
  const guard = new AuthRateLimitGuard();
  const context = requestContext('198.51.100.201', '/login');
  for (let i = 0; i < 10; i += 1) assert.equal(guard.canActivate(context), true);
  assert.throws(() => guard.canActivate(context), (error: unknown) => error instanceof HttpException && error.getStatus() === 429);
});

test('registration rate limit rejects attempts after the configured threshold', () => {
  const guard = new AuthRateLimitGuard();
  const context = requestContext('198.51.100.202', '/register');
  for (let i = 0; i < 3; i += 1) assert.equal(guard.canActivate(context), true);
  assert.throws(() => guard.canActivate(context), (error: unknown) => error instanceof HttpException && error.getStatus() === 429);
});

function authContext(token: string, organizationId?: string) {
  const request: { headers: Record<string, string>; auth?: unknown } = {
    headers: {
      authorization: `Bearer ${token}`,
      ...(organizationId ? { 'x-organization-id': organizationId } : {}),
    },
  };
  const context = {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
  return { context, request };
}

test('tenant guard accepts only an active membership selected by the authenticated user', async () => {
  const token = signAccessToken('user-1', 0);
  const prisma = {
    user: {
      findFirst: async () => ({
        id: 'user-1',
        email: 'owner@example.test',
        memberships: [
          { organizationId: 'org-a', role: 'OWNER' },
          { organizationId: 'org-b', role: 'CASHIER' },
        ],
      }),
    },
  } as unknown as PrismaService;
  const guard = new AuthGuard(prisma);
  const { context, request } = authContext(token, 'org-b');
  assert.equal(await guard.canActivate(context), true);
  assert.deepEqual(request.auth, {
    userId: 'user-1',
    email: 'owner@example.test',
    organizationId: 'org-b',
    role: 'CASHIER',
  });
});

test('tenant guard rejects an organization that is not a membership', async () => {
  const token = signAccessToken('user-1', 0);
  const prisma = {
    user: {
      findFirst: async () => ({
        id: 'user-1',
        email: 'owner@example.test',
        memberships: [{ organizationId: 'org-a', role: 'OWNER' }],
      }),
    },
  } as unknown as PrismaService;
  const guard = new AuthGuard(prisma);
  const { context } = authContext(token, 'org-outside');
  await assert.rejects(() => guard.canActivate(context), UnauthorizedException);
});

test('tenant guard requires an explicit organization when the user has several memberships', async () => {
  const token = signAccessToken('user-1', 0);
  const prisma = {
    user: {
      findFirst: async () => ({
        id: 'user-1',
        email: 'owner@example.test',
        memberships: [
          { organizationId: 'org-a', role: 'OWNER' },
          { organizationId: 'org-b', role: 'CASHIER' },
        ],
      }),
    },
  } as unknown as PrismaService;
  const guard = new AuthGuard(prisma);
  const { context } = authContext(token);
  await assert.rejects(() => guard.canActivate(context), UnauthorizedException);
});
