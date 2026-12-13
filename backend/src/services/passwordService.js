import bcrypt from 'bcryptjs';
import { config } from '../config/env.js';

/**
 * Automatically generates a fresh random cryptographic salt and hashes the password.
 */
export async function hashPassword(plainPassword) {
  const salt = await bcrypt.genSalt(config.bcryptSaltRounds);
  return bcrypt.hash(String(plainPassword), salt);
}

/**
 * Verifies a plain-text password against its stored bcrypt hash.
 */
export async function verifyPassword(plainPassword, passwordHash) {
  if (!plainPassword || !passwordHash) return false;
  return bcrypt.compare(String(plainPassword), String(passwordHash));
}
