import { Router } from 'express';
import MoodEntry from '../models/MoodEntry.js';
import MoodNote from '../models/MoodNote.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';

const router = Router();

// Personal mood history chart (1-5 scale)
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const moods = await MoodEntry.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(14)
      .lean();
    moods.reverse();
    return res.json({ moods });
  } catch (err) {
    return next(err);
  }
});

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const mood = String(req.body.mood || '').trim();
    const rawVal = Number(req.body.value);
    const value = rawVal > 5 ? Math.max(1, Math.min(5, Math.round(rawVal / 20))) : rawVal;
    const note = String(req.body.note || '').trim();
    const label = new Date().toLocaleDateString('en-US', { weekday: 'short' });

    if (!mood || Number.isNaN(value) || value < 1 || value > 5) {
      return res.status(400).json({ error: 'Valid mood and score (1–5) are required.' });
    }

    const entry = await MoodEntry.create({
      userId: req.user._id,
      mood,
      label,
      value,
      note,
    });

    return res.status(201).json({ entry });
  } catch (err) {
    return next(err);
  }
});

// 24-Hour Instagram/Messenger-style Mood Notes
// Privacy rule: Patients see their own active 24h note + verified doctors' uplifting notes (never other patients' notes).
// Verified Doctors & Admin see all active 24h notes so they can check in on anyone struggling.
router.get('/notes', optionalAuth, async (req, res, next) => {
  try {
    const now = new Date();
    let filter = {
      expiresAt: { $gt: now },
      authorRole: 'doctor',
      authorDoctorVerified: true,
    };

    if (req.user) {
      if (req.user.role === 'admin' || (req.user.role === 'doctor' && req.user.isDoctorVerified)) {
        filter = { expiresAt: { $gt: now } };
      } else {
        filter = {
          expiresAt: { $gt: now },
          $or: [
            { userId: req.user._id },
            { authorRole: 'doctor', authorDoctorVerified: true },
          ],
        };
      }
    }

    const notes = await MoodNote.find(filter).sort({ createdAt: -1 }).lean();
    res.json({ notes });
  } catch (err) {
    next(err);
  }
});

// Post or replace active 24h Mood Note (auto-expires after 24 hours; also logs a personal MoodEntry check-in)
router.post('/notes', requireAuth, async (req, res, next) => {
  try {
    const moodEmoji = String(req.body.moodEmoji || '🌿').trim().slice(0, 8);
    const mood = String(req.body.mood || 'Reflective').trim().slice(0, 32);
    const noteText = String(req.body.note || '').trim().slice(0, 120);
    const rawVal = Number(req.body.value);
    const value = Number.isNaN(rawVal) ? 3 : Math.max(1, Math.min(5, rawVal));

    if (!noteText) {
      return res.status(400).json({ error: 'Write a short thought (up to 120 chars) for your 24h Mood Note.' });
    }

    // Like Instagram/Messenger Notes: one active 24h note per user (replaces previous active note cleanly)
    await MoodNote.deleteMany({ userId: req.user._id });

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const displayName =
      req.user.role === 'doctor'
        ? req.user.fullName || req.user.pseudonym
        : req.user.role === 'admin'
          ? 'SilentSupport Admin'
          : req.user.pseudonym;

    const note = await MoodNote.create({
      userId: req.user._id,
      pseudonym: displayName,
      authorRole: req.user.role,
      authorDoctorVerified: req.user.role === 'doctor' && Boolean(req.user.isDoctorVerified),
      moodEmoji,
      mood,
      note: noteText,
      value,
      expiresAt,
    });

    const label = new Date().toLocaleDateString('en-US', { weekday: 'short' });
    const entry = await MoodEntry.create({
      userId: req.user._id,
      mood,
      label,
      value,
      note: noteText,
    });

    res.status(201).json({ note, entry });
  } catch (err) {
    next(err);
  }
});

// User can remove their 24h Mood Note anytime (or Admin can remove any)
router.delete('/notes/:id', requireAuth, async (req, res, next) => {
  try {
    const note = await MoodNote.findById(req.params.id);
    if (!note) {
      return res.status(404).json({ error: 'Mood note not found or already expired.' });
    }
    if (!note.userId.equals(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden. You can only remove your own 24h mood note.' });
    }
    await note.deleteOne();
    res.json({ message: '24-hour Mood Note removed.' });
  } catch (err) {
    next(err);
  }
});

export default router;
