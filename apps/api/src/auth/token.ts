import { createHmac, timingSafeEqual } from 'node:crypto';

export interface AccessTokenPayload { sub: string; ver: number; iat: number; exp: number; }
function secret(): string {
  const value = process.env.JWT_ACCESS_SECRET;
  if (!value || value.length < 32) throw new Error('JWT_ACCESS_SECRET doit contenir au moins 32 caractères.');
  return value;
}
function encode(value: object): string { return Buffer.from(JSON.stringify(value)).toString('base64url'); }
export function signAccessToken(userId: string, tokenVersion: number): string {
  const now = Math.floor(Date.now() / 1000);
  const head = encode({ alg: 'HS256', typ: 'JWT' });
  const body = encode({ sub: userId, ver: tokenVersion, iat: now, exp: now + 900 });
  const input = head + '.' + body;
  const signature = createHmac('sha256', secret()).update(input).digest('base64url');
  return input + '.' + signature;
}
export function verifyAccessToken(token: string): AccessTokenPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const input = parts[0] + '.' + parts[1];
    const expected = createHmac('sha256', secret()).update(input).digest();
    const supplied = Buffer.from(parts[2], 'base64url');
    if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) return null;
    const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')) as { alg?: string };
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as AccessTokenPayload;
    if (header.alg !== 'HS256' || !payload.sub || !Number.isInteger(payload.ver) || !Number.isInteger(payload.iat) || !Number.isInteger(payload.exp) || payload.exp <= Math.floor(Date.now() / 1000) || payload.iat > Math.floor(Date.now() / 1000) + 60) return null;
    return payload;
  } catch { return null; }
}
