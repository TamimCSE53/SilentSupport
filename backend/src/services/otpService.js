import crypto from 'node:crypto';

const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes

export function generateOtpCode() {
  return String(crypto.randomInt(100000, 1000000));
}

export function hashOtp(code) {
  return crypto.createHash('sha256').update(String(code)).digest('hex');
}

export function createOtpPayload() {
  const code = generateOtpCode();
  return {
    code,
    otpHash: hashOtp(code),
    otpExpiresAt: new Date(Date.now() + OTP_TTL_MS),
  };
}

export function verifyOtpAgainstUser(user, submittedCode) {
  if (!user.otpHash || !user.otpExpiresAt) {
    return { valid: false, reason: 'No active verification code. Please request a new one.' };
  }
  if (new Date(user.otpExpiresAt).getTime() < Date.now()) {
    return { valid: false, reason: 'Verification code has expired. Please request a new code.' };
  }
  const incomingHash = hashOtp(String(submittedCode || '').trim());
  const valid = crypto.timingSafeEqual(Buffer.from(incomingHash), Buffer.from(user.otpHash));
  return valid ? { valid: true } : { valid: false, reason: 'Invalid 6-digit verification code.' };
}
