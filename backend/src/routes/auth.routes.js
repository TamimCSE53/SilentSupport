import crypto from 'node:crypto';
import { Router } from 'express';
import { hashPassword, verifyPassword } from '../services/passwordService.js';
import User from '../models/User.js';
import AdminNotification from '../models/AdminNotification.js';
import { config } from '../config/env.js';
import { createOtpPayload, verifyOtpAgainstUser } from '../services/otpService.js';
import { sendTwoFactorEmail } from '../services/brevoService.js';
import { requireAuth, signAuthToken } from '../middleware/auth.js';

const router = Router();

function normalizePseudonym(raw) {
  const cleaned = String(raw || '').trim().replace(/\s+/g, '');
  if (!cleaned) return '';
  return cleaned.startsWith('@') ? cleaned : `@${cleaned}`;
}

function getDeviceIdFromReq(req) {
  return String(req.body?.deviceId || req.headers['x-device-id'] || '').trim();
}

function hashDeviceId(deviceId) {
  return crypto.createHash('sha256').update(String(deviceId)).digest('hex');
}

function isTrustedDevice(user, deviceId) {
  if (!deviceId || !Array.isArray(user.trustedDevices) || user.trustedDevices.length === 0) {
    return false;
  }
  const incomingHash = hashDeviceId(deviceId);
  return user.trustedDevices.some((d) => d.deviceHash === incomingHash);
}

function registerTrustedDevice(user, deviceId, userAgent = '') {
  if (!deviceId) return;
  const deviceHash = hashDeviceId(deviceId);
  const label = String(userAgent || 'Browser Device').slice(0, 80);
  const existing = (user.trustedDevices || []).find((d) => d.deviceHash === deviceHash);
  if (existing) {
    existing.lastUsedAt = new Date();
    return;
  }
  user.trustedDevices = [...(user.trustedDevices || []).slice(-9), { deviceHash, label, lastUsedAt: new Date() }];
}

export function sanitizeUser(user) {
  return {
    id: user._id.toString(),
    pseudonym: user.pseudonym,
    fullName: user.fullName || '',
    email: user.email,
    role: user.role,
    twoFactorEnabled: user.twoFactorEnabled,
    isVerified: user.isVerified,
    isDoctorVerified: Boolean(user.isDoctorVerified),
    doctorVerificationStatus: user.doctorVerificationStatus || 'none',
    specialization: user.specialization || '',
    licenseNumber: user.licenseNumber || '',
    bio: user.bio || '',
    sessionFee: user.sessionFee ?? 25,
    verifiedAt: user.verifiedAt || null,
    isSuspended: Boolean(user.isSuspended),
    createdAt: user.createdAt,
  };
}

function sanitizePublicDoctor(doctor) {
  return {
    id: doctor._id.toString(),
    pseudonym: doctor.pseudonym,
    fullName: doctor.fullName || doctor.pseudonym,
    isDoctorVerified: Boolean(doctor.isDoctorVerified),
    doctorVerificationStatus: doctor.doctorVerificationStatus,
    specialization: doctor.specialization || 'Mental Health Specialist',
    licenseNumber: doctor.licenseNumber || '',
    bio: doctor.bio || '',
    sessionFee: doctor.sessionFee ?? 25,
    verifiedAt: doctor.verifiedAt || null,
  };
}

router.get('/admin-config', (_req, res) => {
  res.json({ adminEmail: config.adminEmail });
});

// Public directory ONLY of Admin-verified Doctors (never exposes patient pages)
router.get('/doctors', async (_req, res, next) => {
  try {
    const doctors = await User.find({
      role: 'doctor',
      isVerified: true,
      isDoctorVerified: true,
      doctorVerificationStatus: 'approved',
      isSuspended: false,
    })
      .select('-passwordHash -otpHash -email')
      .sort({ verifiedAt: -1, createdAt: -1 })
      .lean();

    res.json({
      doctors: doctors.map(sanitizePublicDoctor),
    });
  } catch (err) {
    next(err);
  }
});

// Individual verified doctor profile only; never resolves patient pages publicly
router.get('/doctors/:id', async (req, res, next) => {
  try {
    const doctor = await User.findOne({
      _id: req.params.id,
      role: 'doctor',
      isVerified: true,
      isDoctorVerified: true,
      isSuspended: false,
    }).select('-passwordHash -otpHash -email');

    if (!doctor) {
      return res.status(404).json({ error: 'Verified doctor profile not found.' });
    }
    return res.json({ doctor: sanitizePublicDoctor(doctor) });
  } catch (err) {
    next(err);
  }
});

router.post('/register', async (req, res, next) => {
  try {
    const requestedRole = req.body.accountType === 'doctor' || req.body.role === 'doctor' ? 'doctor' : 'patient';
    const pseudonym = normalizePseudonym(req.body.pseudonym);
    const fullName = String(req.body.fullName || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const specialization = String(req.body.specialization || '').trim();
    const licenseNumber = String(req.body.licenseNumber || '').trim();
    const bio = String(req.body.bio || '').trim();
    const parsedFee = Number(req.body.sessionFee);
    const sessionFee = Number.isFinite(parsedFee) && parsedFee >= 0 ? parsedFee : 25;

    if (!pseudonym || pseudonym.length < 3) {
      return res.status(400).json({ error: 'Please generate or enter a pseudonym/handle (at least 3 characters).' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'A valid email is required for Brevo 2FA verification.' });
    }
    if (email === config.adminEmail) {
      return res.status(403).json({ error: 'This email is reserved for the fixed administrator account.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }
    if (requestedRole === 'doctor' && (!fullName || !specialization || !licenseNumber)) {
      return res.status(400).json({
        error: 'Doctors must provide Full Name, Specialization, and Medical License/Registration ID for admin verification.',
      });
    }

    const existingEmail = await User.findOne({ email });
    if (existingEmail && existingEmail.isVerified) {
      return res.status(409).json({ error: 'An account with this email already exists. Please log in.' });
    }

    const existingPseudo = await User.findOne({ pseudonym });
    if (existingPseudo && (!existingEmail || !existingPseudo._id.equals(existingEmail._id))) {
      return res.status(409).json({ error: 'That pseudonym/handle is already taken.' });
    }

    const passwordHash = await hashPassword(password);
    const { code, otpHash, otpExpiresAt } = createOtpPayload();

    const doctorFields =
      requestedRole === 'doctor'
        ? {
            role: 'doctor',
            fullName,
            specialization,
            licenseNumber,
            bio,
            sessionFee,
            isDoctorVerified: false,
            doctorVerificationStatus: 'pending',
          }
        : {
            role: 'patient',
            fullName,
            specialization: '',
            licenseNumber: '',
            bio: '',
            isDoctorVerified: false,
            doctorVerificationStatus: 'none',
          };

    let user = existingEmail;
    if (!user) {
      user = await User.create({
        pseudonym,
        email,
        passwordHash,
        isVerified: false,
        twoFactorEnabled: true,
        otpHash,
        otpExpiresAt,
        otpPurpose: 'register',
        ...doctorFields,
      });
    } else {
      Object.assign(user, {
        pseudonym,
        passwordHash,
        otpHash,
        otpExpiresAt,
        otpPurpose: 'register',
        ...doctorFields,
      });
      await user.save();
    }

    const delivery = await sendTwoFactorEmail({
      toEmail: email,
      pseudonym,
      code,
      purpose: 'register',
    });

    return res.status(201).json({
      requires2FA: true,
      email,
      role: requestedRole,
      purpose: 'register',
      message: delivery.delivered
        ? `We sent a 6-digit Brevo 2FA code to ${email}.`
        : `Brevo API key not set (dev mode). Use 2FA code: ${delivery.devCode}`,
      devCode: delivery.devCode || undefined,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/verify-registration', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const code = String(req.body.code || '').trim();

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'Registration record not found.' });
    }

    const check = verifyOtpAgainstUser(user, code, 'register');
    if (!check.valid) {
      return res.status(400).json({ error: check.reason });
    }

    user.isVerified = true;
    user.otpHash = null;
    user.otpExpiresAt = null;
    user.otpPurpose = null;
    user.lastLoginAt = new Date();
    registerTrustedDevice(user, getDeviceIdFromReq(req), req.headers['user-agent']);
    await user.save();

    if (user.role === 'doctor') {
      await AdminNotification.create({
        type: 'doctor_registration',
        title: 'New Doctor Pending Verification',
        message: `${user.fullName || user.pseudonym} (${user.specialization}) registered as a doctor (${user.licenseNumber}) and needs admin approval.`,
        actorId: user._id,
        actorPseudonym: user.pseudonym,
        actorEmail: user.email,
        relatedId: user._id.toString(),
        meta: {
          specialization: user.specialization,
          licenseNumber: user.licenseNumber,
        },
      });
    }

    const token = signAuthToken(user);
    return res.json({
      token,
      user: sanitizeUser(user),
      message:
        user.role === 'doctor'
          ? 'Email verified! Your doctor profile is now pending Admin verification before receiving a Verified Doctor mark.'
          : 'Email verified via Brevo 2FA. Welcome to SilentSupport.',
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const identifier = String(req.body.identifier || req.body.email || '').trim();
    const password = String(req.body.password || '');

    if (!identifier || !password) {
      return res.status(400).json({ error: 'Please enter your email/pseudonym and password.' });
    }

    const lookup = identifier.includes('@') && !identifier.startsWith('@')
      ? { email: identifier.toLowerCase() }
      : { pseudonym: normalizePseudonym(identifier) };

    const user = await User.findOne(lookup);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }
    if (user.isSuspended) {
      return res.status(403).json({ error: 'Your account has been suspended by the administrator.' });
    }
    if (user.role === 'admin' || user.email === config.adminEmail) {
      return res.status(403).json({ error: 'Administrator accounts must sign in through the dedicated Admin Portal.' });
    }

    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    const deviceId = getDeviceIdFromReq(req);

    // Patient & Doctor only require 2FA on first sign-up verification OR when logging in from a new device
    if (user.isVerified && isTrustedDevice(user, deviceId)) {
      registerTrustedDevice(user, deviceId, req.headers['user-agent']);
      user.lastLoginAt = new Date();
      await user.save();
      const token = signAuthToken(user);
      return res.json({
        requires2FA: false,
        trustedDevice: true,
        token,
        user: sanitizeUser(user),
      });
    }

    const { code, otpHash, otpExpiresAt } = createOtpPayload();
    user.otpHash = otpHash;
    user.otpExpiresAt = otpExpiresAt;
    user.otpPurpose = user.isVerified ? 'login' : 'register';
    await user.save();

    const delivery = await sendTwoFactorEmail({
      toEmail: user.email,
      pseudonym: user.pseudonym,
      code,
      purpose: user.otpPurpose,
    });

    return res.json({
      requires2FA: true,
      newDeviceDetected: user.isVerified,
      email: user.email,
      purpose: user.otpPurpose,
      message: delivery.delivered
        ? `New device detected — 6-digit Brevo 2FA verification code sent to ${user.email}.`
        : `New device detected (dev mode). Use 2FA code: ${delivery.devCode}`,
      devCode: delivery.devCode || undefined,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/admin/login', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (email !== config.adminEmail) {
      return res.status(403).json({
        error: `Admin Portal is locked strictly to the fixed email (${config.adminEmail}).`,
      });
    }

    const admin = await User.findOne({ email: config.adminEmail, role: 'admin' });
    if (!admin) {
      return res.status(500).json({ error: 'Fixed admin record is unavailable.' });
    }

    const ok = await verifyPassword(password, admin.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: 'Invalid administrator password.' });
    }

    const { code, otpHash, otpExpiresAt } = createOtpPayload();
    admin.otpHash = otpHash;
    admin.otpExpiresAt = otpExpiresAt;
    admin.otpPurpose = 'admin-login';
    await admin.save();

    const delivery = await sendTwoFactorEmail({
      toEmail: admin.email,
      pseudonym: admin.pseudonym,
      code,
      purpose: 'admin-login',
    });

    return res.json({
      requires2FA: true,
      email: admin.email,
      purpose: 'admin-login',
      message: delivery.delivered
        ? `Admin 2FA security code sent via Brevo to ${admin.email}.`
        : `Brevo API key not set (dev mode). Use Admin 2FA code: ${delivery.devCode}`,
      devCode: delivery.devCode || undefined,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/verify-2fa', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const code = String(req.body.code || '').trim();
    const purpose = String(req.body.purpose || 'login');

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'Account not found.' });
    }
    if (user.isSuspended) {
      return res.status(403).json({ error: 'Account suspended by administrator.' });
    }

    const isAdminAccount = user.role === 'admin' || user.email === config.adminEmail;
    const expectedPurpose = isAdminAccount
      ? 'admin-login'
      : purpose === 'admin-login'
        ? 'admin-login'
        : user.otpPurpose || 'login';
    if (expectedPurpose === 'admin-login' && user.email !== config.adminEmail) {
      return res.status(403).json({ error: 'Forbidden admin login attempt.' });
    }

    const check = verifyOtpAgainstUser(user, code, expectedPurpose);
    if (!check.valid) {
      return res.status(400).json({ error: check.reason });
    }

    user.isVerified = true;
    user.otpHash = null;
    user.otpExpiresAt = null;
    user.otpPurpose = null;
    user.lastLoginAt = new Date();
    if (!isAdminAccount) {
      registerTrustedDevice(user, getDeviceIdFromReq(req), req.headers['user-agent']);
    }
    await user.save();

    const token = signAuthToken(user, { admin2faVerified: isAdminAccount });
    return res.json({
      token,
      user: {
        ...sanitizeUser(user),
        admin2faVerified: isAdminAccount,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/resend-otp', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'Account not found.' });
    }

    const purpose = user.role === 'admin' ? 'admin-login' : user.otpPurpose || 'login';
    const { code, otpHash, otpExpiresAt } = createOtpPayload();
    user.otpHash = otpHash;
    user.otpExpiresAt = otpExpiresAt;
    user.otpPurpose = purpose;
    await user.save();

    const delivery = await sendTwoFactorEmail({
      toEmail: user.email,
      pseudonym: user.pseudonym,
      code,
      purpose,
    });

    return res.json({
      message: delivery.delivered
        ? `A fresh 6-digit Brevo 2FA code was sent to ${user.email}.`
        : `Brevo API key not set (dev mode). New 2FA code: ${delivery.devCode}`,
      devCode: delivery.devCode || undefined,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({
    user: {
      ...sanitizeUser(req.user),
      admin2faVerified: Boolean(req.admin2faVerified),
    },
  });
});

export default router;
