import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config();

const RUNTIME_SECRETS_FILE = path.resolve(process.cwd(), '.runtime-secrets.json');

function isPlaceholderSecret(val = '') {
  const lower = String(val || '').trim().toLowerCase();
  return (
    !lower ||
    lower.startsWith('replace-with-') ||
    lower.startsWith('dev-') ||
    lower.startsWith('change-me') ||
    lower.length < 24
  );
}

function resolveJwtSecret() {
  const envSecret = process.env.JWT_SECRET;
  if (!isPlaceholderSecret(envSecret)) {
    return envSecret.trim();
  }

  try {
    if (fs.existsSync(RUNTIME_SECRETS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(RUNTIME_SECRETS_FILE, 'utf8'));
      if (parsed?.jwtSecret && !isPlaceholderSecret(parsed.jwtSecret)) {
        return parsed.jwtSecret;
      }
    }
  } catch {
    // Ignore read errors and generate a fresh secret below.
  }

  const generated = crypto.randomBytes(64).toString('hex');
  try {
    fs.writeFileSync(
      RUNTIME_SECRETS_FILE,
      JSON.stringify({ jwtSecret: generated, createdAt: new Date().toISOString() }, null, 2),
      { mode: 0o600 }
    );
    console.log('[Security] Auto-generated persistent JWT_SECRET in .runtime-secrets.json');
  } catch {
    console.log('[Security] Auto-generated ephemeral JWT_SECRET for this runtime');
  }
  return generated;
}

const port = Number(process.env.PORT) || 5000;
const publicApiUrl =
  process.env.PUBLIC_API_URL ||
  process.env.RENDER_EXTERNAL_URL ||
  `http://localhost:${port}`;

export const config = {
  port,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  publicApiUrl: publicApiUrl.replace(/\/$/, ''),
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/silent_support',
  jwtSecret: resolveJwtSecret(),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  bcryptSaltRounds: Math.max(10, Number(process.env.BCRYPT_SALT_ROUNDS) || 12),
  adminEmail: (process.env.ADMIN_EMAIL || 'admin@silentsupport.app').trim().toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD || 'ChangeMeAdmin123!',
  adminPseudonym: process.env.ADMIN_PSEUDONYM || '@SilentGuardian',

  // Email delivery mode: 'brevo' (recommended on Render), 'smtp' (future/VPS), or 'auto'
  emailProvider: (process.env.EMAIL_PROVIDER || 'brevo').trim().toLowerCase(),

  // Primary HTTPS Email API: Brevo (works on Render & serverless hosts where SMTP ports are blocked)
  brevoApiKey: (process.env.BREVO_API_KEY || '').trim(),
  brevoSenderEmail: (process.env.BREVO_SENDER_EMAIL || 'noreply@silentsupport.app').trim(),
  brevoSenderName: (process.env.BREVO_SENDER_NAME || 'SilentSupport Security').trim(),

  // Optional Future SMTP Transport (Nodemailer)
  smtp: {
    host: (process.env.SMTP_HOST || '').trim(),
    port: Number(process.env.SMTP_PORT) || 587,
    secure: String(process.env.SMTP_SECURE || 'false').toLowerCase() === 'true',
    user: (process.env.SMTP_USER || '').trim(),
    pass: (process.env.SMTP_PASS || '').trim(),
    fromEmail: (process.env.SMTP_FROM_EMAIL || process.env.BREVO_SENDER_EMAIL || 'noreply@silentsupport.app').trim(),
    fromName: (process.env.SMTP_FROM_NAME || process.env.BREVO_SENDER_NAME || 'SilentSupport Security').trim(),
  },
};
