import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import User from '../models/User.js';

export function signAuthToken(user, { admin2faVerified = false } = {}) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      email: user.email,
      pseudonym: user.pseudonym,
      role: user.role,
      admin2faVerified: user.role === 'admin' ? Boolean(admin2faVerified) : false,
    },
    config.jwtSecret,
    { expiresIn: user.role === 'admin' ? '4h' : config.jwtExpiresIn }
  );
}

function extractToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return null;
}

export async function optionalAuth(req, _res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      req.user = null;
      return next();
    }
    const payload = jwt.verify(token, config.jwtSecret);
    const user = await User.findById(payload.sub).select('-passwordHash -otpHash');
    req.user = user && !user.isSuspended ? user : null;
    req.admin2faVerified = Boolean(payload.admin2faVerified);
  } catch {
    req.user = null;
    req.admin2faVerified = false;
  }
  return next();
}

export async function requireAuth(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please log in.' });
    }
    const payload = jwt.verify(token, config.jwtSecret);
    const user = await User.findById(payload.sub).select('-passwordHash -otpHash');
    if (!user || !user.isVerified) {
      return res.status(401).json({ error: 'Invalid or unverified session.' });
    }
    if (user.isSuspended) {
      return res.status(403).json({ error: 'Account suspended by administrator.' });
    }
    req.user = user;
    req.admin2faVerified = Boolean(payload.admin2faVerified);
    return next();
  } catch {
    return res.status(401).json({ error: 'Session expired or invalid token.' });
  }
}

export async function requireAdmin(req, res, next) {
  await requireAuth(req, res, async () => {
    if (req.user.role !== 'admin' || req.user.email !== config.adminEmail || !req.admin2faVerified) {
      return res.status(403).json({
        error: 'Forbidden. Restricted to fixed administrator account with active 2FA session.',
      });
    }
    return next();
  });
}

export async function requireDoctorOrAdmin(req, res, next) {
  await requireAuth(req, res, async () => {
    if (req.user.role === 'admin' && req.user.email === config.adminEmail && req.admin2faVerified) {
      return next();
    }
    if (req.user.role === 'doctor' && req.user.isDoctorVerified) {
      return next();
    }
    return res.status(403).json({
      error: 'Restricted to Admin-verified doctors and administrators.',
    });
  });
}
