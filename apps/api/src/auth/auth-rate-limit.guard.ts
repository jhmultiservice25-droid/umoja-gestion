import { CanActivate, ExecutionContext, HttpException, HttpStatus, Injectable } from '@nestjs/common';

type RequestWithNetwork = {
  ip?: string;
  socket?: { remoteAddress?: string };
  route?: { path?: string };
};

@Injectable()
export class AuthRateLimitGuard implements CanActivate {
  private static readonly attempts = new Map<string, { count: number; resetAt: number }>();
  private static requestsSinceCleanup = 0;

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RequestWithNetwork>();
    const ip = request.ip || request.socket?.remoteAddress || 'unknown';
    const isRegistration = request.route?.path?.includes('register') ?? false;
    const windowMs = isRegistration ? 60 * 60 * 1000 : 15 * 60 * 1000;
    const limit = isRegistration ? 3 : 10;
    const key = `${isRegistration ? 'register' : 'login'}:${ip}`;
    const now = Date.now();

    AuthRateLimitGuard.requestsSinceCleanup += 1;
    if (AuthRateLimitGuard.requestsSinceCleanup >= 128) {
      AuthRateLimitGuard.requestsSinceCleanup = 0;
      for (const [entryKey, entry] of AuthRateLimitGuard.attempts) {
        if (entry.resetAt <= now) AuthRateLimitGuard.attempts.delete(entryKey);
      }
    }

    const current = AuthRateLimitGuard.attempts.get(key);
    if (!current && AuthRateLimitGuard.attempts.size >= 10000) {
      throw new HttpException('Service temporairement limité. Réessayez plus tard.', HttpStatus.TOO_MANY_REQUESTS);
    }
    if (!current || current.resetAt <= now) {
      AuthRateLimitGuard.attempts.set(key, { count: 1, resetAt: now + windowMs });
    } else if (current.count >= limit) {
      throw new TooManyRequestsException('Trop de tentatives. Réessayez plus tard.', HttpStatus.TOO_MANY_REQUESTS);
    } else {
      current.count += 1;
    }
    return true;
  }
}
