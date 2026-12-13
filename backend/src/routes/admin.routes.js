import fs from 'node:fs/promises';
import path from 'node:path';
import { Router } from 'express';
import User from '../models/User.js';
import ForumPost from '../models/ForumPost.js';
import ChatThread from '../models/ChatThread.js';
import ChatMessage from '../models/ChatMessage.js';
import MoodEntry from '../models/MoodEntry.js';
import ContactMessage from '../models/ContactMessage.js';
import SessionBooking from '../models/SessionBooking.js';
import AdminNotification from '../models/AdminNotification.js';
import { requireAdmin } from '../middleware/auth.js';
import { UPLOADS_DIR } from '../middleware/upload.js';

const router = Router();

router.use(requireAdmin);

// Full control center snapshot: stats, notifications, doctors (pending & verified), patients, bookings, posts, threads, messages
router.get('/overview', async (_req, res, next) => {
  try {
    const [
      totalUsers,
      totalPatients,
      totalVerifiedDoctors,
      pendingDoctorsCount,
      totalPosts,
      flaggedPostsCount,
      totalMoods,
      totalChats,
      crisisChatsCount,
      totalBookings,
      unreadNotificationsCount,
      allUsers,
      allPosts,
      allBookings,
      allThreads,
      notifications,
      contacts,
    ] = await Promise.all([
      User.countDocuments({ role: { $ne: 'admin' } }),
      User.countDocuments({ role: 'patient' }),
      User.countDocuments({ role: 'doctor', isDoctorVerified: true }),
      User.countDocuments({ role: 'doctor', doctorVerificationStatus: 'pending' }),
      ForumPost.countDocuments(),
      ForumPost.countDocuments({ flagged: true }),
      MoodEntry.countDocuments(),
      ChatThread.countDocuments(),
      ChatThread.countDocuments({ crisisFlagged: true }),
      SessionBooking.countDocuments(),
      AdminNotification.countDocuments({ isRead: false }),
      User.find({ role: { $ne: 'admin' } }).select('-passwordHash -otpHash').sort({ createdAt: -1 }).lean(),
      ForumPost.find().sort({ createdAt: -1 }).lean(),
      SessionBooking.find().sort({ createdAt: -1 }).lean(),
      ChatThread.find().sort({ lastMessageAt: -1 }).lean(),
      AdminNotification.find().sort({ createdAt: -1 }).limit(60).lean(),
      ContactMessage.find().sort({ createdAt: -1 }).limit(30).lean(),
    ]);

    const verifiedRevenue = allBookings
      .filter((b) => b.paymentStatus === 'qr_scanned_paid' || b.paymentStatus === 'verified')
      .reduce((sum, b) => sum + (Number(b.amount) || 0), 0);

    const doctors = allUsers.filter((u) => u.role === 'doctor');
    const patients = allUsers.filter((u) => u.role === 'patient');
    const totalComments = allPosts.reduce((sum, p) => sum + (p.replies?.length || 0), 0);

    res.json({
      stats: {
        totalUsers,
        totalPatients,
        totalVerifiedDoctors,
        pendingDoctorsCount,
        totalPosts,
        totalComments,
        flaggedPostsCount,
        totalMoods,
        totalChats,
        crisisChatsCount,
        totalBookings,
        unreadNotificationsCount,
        verifiedRevenue,
      },
      doctors,
      patients,
      users: allUsers,
      posts: allPosts,
      bookings: allBookings,
      threads: allThreads,
      notifications,
      contacts,
    });
  } catch (err) {
    next(err);
  }
});

// Doctor Approval / Verification -> adds Verified Doctor mark across the app
router.patch('/doctors/:id/verify', async (req, res, next) => {
  try {
    const action = String(req.body.action || 'approve').toLowerCase();
    const doctor = await User.findOne({ _id: req.params.id, role: 'doctor' }).select('-passwordHash -otpHash');
    if (!doctor) {
      return res.status(404).json({ error: 'Doctor account not found.' });
    }

    if (action === 'approve') {
      doctor.isDoctorVerified = true;
      doctor.doctorVerificationStatus = 'approved';
      doctor.verifiedAt = new Date();
    } else if (action === 'reject') {
      doctor.isDoctorVerified = false;
      doctor.doctorVerificationStatus = 'rejected';
      doctor.verifiedAt = null;
    } else {
      doctor.isDoctorVerified = false;
      doctor.doctorVerificationStatus = 'pending';
      doctor.verifiedAt = null;
    }

    await doctor.save();
    res.json({ doctor });
  } catch (err) {
    next(err);
  }
});

// Suspend / Unsuspend any patient or doctor
router.patch('/users/:id/suspend', async (req, res, next) => {
  try {
    const user = await User.findOne({ _id: req.params.id, role: { $ne: 'admin' } }).select('-passwordHash -otpHash');
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }
    user.isSuspended = Boolean(req.body.suspended);
    await user.save();
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

// Delete any user/doctor/patient completely
router.delete('/users/:id', async (req, res, next) => {
  try {
    const user = await User.findOneAndDelete({ _id: req.params.id, role: { $ne: 'admin' } });
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }
    res.json({ message: 'Account removed by administrator.' });
  } catch (err) {
    next(err);
  }
});

// Notifications management
router.patch('/notifications/read-all', async (_req, res, next) => {
  try {
    await AdminNotification.updateMany({ isRead: false }, { isRead: true });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.patch('/notifications/:id/read', async (req, res, next) => {
  try {
    const notification = await AdminNotification.findByIdAndUpdate(
      req.params.id,
      { isRead: true },
      { new: true }
    );
    res.json({ notification });
  } catch (err) {
    next(err);
  }
});

// Booking & Payment control
router.patch('/sessions/:id', async (req, res, next) => {
  try {
    const update = {};
    if (req.body.paymentStatus) {
      update.paymentStatus = req.body.paymentStatus;
      if (req.body.paymentStatus === 'verified') {
        update.verifiedByAdminAt = new Date();
      }
    }
    if (req.body.bookingStatus) {
      update.bookingStatus = req.body.bookingStatus;
    }

    const booking = await SessionBooking.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found.' });
    }
    res.json({ booking });
  } catch (err) {
    next(err);
  }
});

router.delete('/sessions/:id', async (req, res, next) => {
  try {
    const deleted = await SessionBooking.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Booking not found.' });
    }
    res.json({ message: 'Session booking removed.' });
  } catch (err) {
    next(err);
  }
});

// Posts full control (edit/hide/publish/clear-flag/delete/comment/delete-comment)
router.patch('/posts/:id', async (req, res, next) => {
  try {
    const update = {};
    if (req.body.status && ['published', 'hidden'].includes(req.body.status)) {
      update.status = req.body.status;
    }
    if (typeof req.body.flagged === 'boolean') {
      update.flagged = req.body.flagged;
      if (!req.body.flagged) update.flagReason = '';
    }
    if (typeof req.body.title === 'string' && req.body.title.trim()) {
      update.title = req.body.title.trim().slice(0, 140);
    }
    if (typeof req.body.content === 'string') {
      update.content = req.body.content.trim().slice(0, 4000);
    }

    const post = await ForumPost.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }
    res.json({ post });
  } catch (err) {
    next(err);
  }
});

router.post('/posts/:id/replies', async (req, res, next) => {
  try {
    const text = String(req.body.text || '').trim();
    if (!text) {
      return res.status(400).json({ error: 'Comment text cannot be empty.' });
    }
    const post = await ForumPost.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }
    post.replies.push({
      authorId: req.user._id,
      authorRole: 'admin',
      authorDoctorVerified: false,
      pseudonym: 'SilentSupport Admin',
      text,
    });
    await post.save();
    res.status(201).json({ post });
  } catch (err) {
    next(err);
  }
});

router.delete('/posts/:id', async (req, res, next) => {
  try {
    const post = await ForumPost.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }
    if (post.mediaUrl && post.mediaUrl.startsWith('/uploads/')) {
      const localFile = path.join(UPLOADS_DIR, path.basename(post.mediaUrl));
      await fs.unlink(localFile).catch(() => {});
    }
    await post.deleteOne();
    res.json({ message: 'Post permanently removed.' });
  } catch (err) {
    next(err);
  }
});

router.delete('/posts/:postId/replies/:replyId', async (req, res, next) => {
  try {
    const post = await ForumPost.findByIdAndUpdate(
      req.params.postId,
      { $pull: { replies: { _id: req.params.replyId } } },
      { new: true }
    );
    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }
    res.json({ post });
  } catch (err) {
    next(err);
  }
});

// Chat threads control
router.patch('/chats/:id/status', async (req, res, next) => {
  try {
    const status = String(req.body.status || '').toLowerCase();
    if (!['open', 'answered', 'closed'].includes(status)) {
      return res.status(400).json({ error: 'Invalid chat status.' });
    }
    const thread = await ChatThread.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!thread) {
      return res.status(404).json({ error: 'Chat thread not found.' });
    }
    res.json({ thread });
  } catch (err) {
    next(err);
  }
});

router.delete('/chats/:id', async (req, res, next) => {
  try {
    const thread = await ChatThread.findByIdAndDelete(req.params.id);
    if (!thread) {
      return res.status(404).json({ error: 'Chat thread not found.' });
    }
    await ChatMessage.deleteMany({ threadId: thread._id });
    res.json({ message: 'Chat thread and messages deleted.' });
  } catch (err) {
    next(err);
  }
});

export default router;
