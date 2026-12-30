import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';

const N = 16384;
const R = 8;
const P = 1;
const KEY_LENGTH = 64;
const MAXMEM = 64 * 1024 * 1024;

function deriveKey(password: string, salt: Buffer, options: { N: number; r: number; p: number }): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(password, salt, KEY_LENGTH, { ...options, maxmem: MAXMEM }, (error, derivedKey) => {
      if (error) reject(error);
      else resolve(derivedKey);
    });
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const derived = await deriveKey(password, salt, { N, r: R, p: P });
  return ['scrypt', N, R, P, salt.toString('base64url'), derived.toString('base64url')].join('$');
}

export async function verifyPassword(password: string, encoded: string): Promise<boolean> {
  try {
    const parts = encoded.split('$');
    if (parts.length !== 6) return false;
    const [algorithm, nText, rText, pText, saltText, hashText] = parts;
    const n = Number(nText), r = Number(rText), p = Number(pText);
    if (algorithm !== 'scrypt' || !saltText || !hashText ||
        !Number.isSafeInteger(n) || n < 2 || (n & (n - 1)) !== 0 ||
        !Number.isSafeInteger(r) || r < 1 || !Number.isSafeInteger(p) || p < 1) return false;
    const salt = Buffer.from(saltText, 'base64url');
    const expected = Buffer.from(hashText, 'base64url');
    if (salt.length !== 16 || expected.length !== KEY_LENGTH) return false;
    const actual = await deriveKey(password, salt, { N: n, r, p });
    return timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}
