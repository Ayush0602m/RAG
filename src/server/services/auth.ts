// Authentication service with JWT and bcrypt
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getSecret } from '#airo/secrets';

const SALT_ROUNDS = 10;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function comparePassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateToken(userId: string): string {
  const secret = getSecret('JWT_SECRET');
  const secretString = typeof secret === 'string' ? secret : 'default-secret-change-in-production';
  return jwt.sign({ userId }, secretString, { expiresIn: '7d' });
}

export function verifyToken(token: string): { userId: string } {
  try {
    const secret = getSecret('JWT_SECRET');
    const secretString = typeof secret === 'string' ? secret : 'default-secret-change-in-production';
    const decoded = jwt.verify(token, secretString) as { userId: string };
    return decoded;
  } catch (error) {
    throw new Error('Invalid or expired token');
  }
}
