import { Router } from 'express';
import ChatThread from '../models/ChatThread.js';
import ChatMessage from '../models/ChatMessage.js';
import User from '../models/User.js';
import AdminNotification from '../models/AdminNotification.js';
import { requireAuth } from '../middleware/auth.js';
import { detectCrisis } from '../services/safetyService.js';

const router = Router();

function ensureChatPrivilege(user) {
  if (user.role === 'doctor' && !user.isDoctorVerified) {
    return {
      allowed: false,
      error: 'Your doctor account is awaiting Admin verification before accessing patient consultations.',
    };
  }
  return { allowed: true };
}

// Patients ONLY see their own threads. Verified doctors & admin see ALL patient threads.
router.get('/threads', requireAuth, async (req, res, next) => {
  try {
    const privilege = ensureChatPrivilege(req.user);
    if (!privilege.allowed) {
      return res.status(403).json({ error: privilege.error, pendingDoctorVerification: true });
    }

    const filter = req.user.role === 'patient' ? { patientId: req.user._id } : {};
    const threads = await ChatThread.find(filter).sort({ lastMessageAt: -1 }).lean();

    res.json({ threads });
  } catch (err) {
    next(err);
  }
});

// Patient creates a new private support thread to doctors
router.post('/threads', requireAuth, async (req, res, next) => {
  try {
    const privilege = ensureChatPrivilege(req.user);
    if (!privilege.allowed) {
      return res.status(403).json({ error: privilege.error });
    }

    const subject = String(req.body.subject || 'Private Consultation').trim();
    const initialMessage = String(req.body.message || '').trim();
    const doctorId = req.body.doctorId ? String(req.body.doctorId).trim() : null;

    if (!initialMessage) {
      return res.status(400).json({ error: 'Please enter a message to start your confidential consultation.' });
    }

    let assignedDoctor = null;
    if (doctorId) {
      assignedDoctor = await User.findOne({
        _id: doctorId,
        role: 'doctor',
        isDoctorVerified: true,
        isSuspended: false,
      });
      if (!assignedDoctor) {
        return res.status(404).json({ error: 'Selected verified doctor not found.' });
      }
    }

    const crisis = detectCrisis(initialMessage);

    const thread = await ChatThread.create({
      patientId: req.user._id,
      patientPseudonym: req.user.pseudonym,
      assignedDoctorId: assignedDoctor ? assignedDoctor._id : null,
      assignedDoctorName: assignedDoctor ? assignedDoctor.fullName || assignedDoctor.pseudonym : 'Verified Care Team',
      subject: subject.slice(0, 140),
      status: 'open',
      crisisFlagged: crisis,
      lastMessagePreview: initialMessage.slice(0, 180),
      lastMessageAt: new Date(),
    });

    const msg = await ChatMessage.create({
      threadId: thread._id,
      patientId: req.user._id,
      senderId: req.user._id,
      senderRole: req.user.role,
      senderName: req.user.role === 'doctor' ? req.user.fullName || req.user.pseudonym : req.user.pseudonym,
      senderVerifiedDoctor: req.user.role === 'doctor' && req.user.isDoctorVerified,
      content: initialMessage,
      crisisFlagged: crisis,
    });

    if (crisis) {
      await AdminNotification.create({
        type: 'crisis_alert',
        title: 'Urgent Crisis Keyword Detected in Chat',
        message: `${req.user.pseudonym} sent a high-risk message in private support chat.`,
        actorId: req.user._id,
        actorPseudonym: req.user.pseudonym,
        actorEmail: req.user.email,
        relatedId: thread._id.toString(),
      });
    }

    res.status(201).json({ thread, messages: [msg], crisisDetected: crisis });
  } catch (err) {
    next(err);
  }
});

// Get messages inside ONE thread (patient strictly blocked from any other patient's thread)
router.get('/threads/:id', requireAuth, async (req, res, next) => {
  try {
    const privilege = ensureChatPrivilege(req.user);
    if (!privilege.allowed) {
      return res.status(403).json({ error: privilege.error });
    }

    const thread = await ChatThread.findById(req.params.id).lean();
    if (!thread) {
      return res.status(404).json({ error: 'Conversation not found.' });
    }

    if (req.user.role === 'patient' && !thread.patientId.equals(req.user._id)) {
      return res.status(403).json({ error: 'Access denied. Patients can only view their own private chat messages.' });
    }

    const messages = await ChatMessage.find({ threadId: thread._id }).sort({ createdAt: 1 }).lean();
    res.json({ thread, messages });
  } catch (err) {
    next(err);
  }
});

// Send a reply/message: patient ONLY in own thread; verified doctors & admin in ANY patient thread
router.post('/threads/:id/messages', requireAuth, async (req, res, next) => {
  try {
    const privilege = ensureChatPrivilege(req.user);
    if (!privilege.allowed) {
      return res.status(403).json({ error: privilege.error });
    }

    const content = String(req.body.content || '').trim();
    if (!content) {
      return res.status(400).json({ error: 'Message content cannot be empty.' });
    }

    const thread = await ChatThread.findById(req.params.id);
    if (!thread) {
      return res.status(404).json({ error: 'Conversation not found.' });
    }

    if (req.user.role === 'patient' && !thread.patientId.equals(req.user._id)) {
      return res.status(403).json({ error: 'Forbidden. Patients cannot view or reply to another patient’s chat.' });
    }

    if (thread.status === 'closed' && req.user.role === 'patient') {
      return res.status(400).json({ error: 'This consultation thread has been closed. Please start a new consultation.' });
    }

    const crisis = detectCrisis(content);
    const senderName =
      req.user.role === 'doctor'
        ? req.user.fullName || req.user.pseudonym
        : req.user.role === 'admin'
          ? 'SilentSupport Admin'
          : req.user.pseudonym;

    const message = await ChatMessage.create({
      threadId: thread._id,
      patientId: thread.patientId,
      senderId: req.user._id,
      senderRole: req.user.role,
      senderName,
      senderVerifiedDoctor: req.user.role === 'doctor' && Boolean(req.user.isDoctorVerified),
      content,
      crisisFlagged: crisis,
    });

    thread.lastMessagePreview = content.slice(0, 180);
    thread.lastMessageAt = new Date();
    if (crisis) thread.crisisFlagged = true;
    if (req.user.role === 'doctor' || req.user.role === 'admin') {
      thread.status = 'answered';
      if (req.user.role === 'doctor' && !thread.assignedDoctorId) {
        thread.assignedDoctorId = req.user._id;
        thread.assignedDoctorName = senderName;
      }
    } else if (thread.status === 'answered') {
      thread.status = 'open';
    }
    await thread.save();

    if (crisis) {
      await AdminNotification.create({
        type: 'crisis_alert',
        title: 'Urgent Crisis Keyword Detected in Chat',
        message: `${req.user.pseudonym} sent a crisis-flagged message in thread "${thread.subject}".`,
        actorId: req.user._id,
        actorPseudonym: req.user.pseudonym,
        actorEmail: req.user.email,
        relatedId: thread._id.toString(),
      });
    }

    res.status(201).json({ thread, message, crisisDetected: crisis });
  } catch (err) {
    next(err);
  }
});

export default router;
