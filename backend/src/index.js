import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { config } from './config/env.js';
import { connectDatabase } from './config/db.js';
import authRoutes from './routes/auth.routes.js';
import chatRoutes from './routes/chat.routes.js';
import postsRoutes from './routes/posts.routes.js';
import moodsRoutes from './routes/moods.routes.js';
import contactRoutes from './routes/contact.routes.js';
import sessionsRoutes from './routes/sessions.routes.js';
import adminRoutes from './routes/admin.routes.js';
import User from './models/User.js';
import ForumPost from './models/ForumPost.js';
import ChatMessage from './models/ChatMessage.js';
import MoodNote from './models/MoodNote.js';
import SessionBooking from './models/SessionBooking.js';
import { errorHandler } from './middleware/errorHandler.js';
import { UPLOADS_DIR } from './middleware/upload.js';

const app = express();
app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(
  cors({
    origin: config.clientOrigin.split(',').map((o) => o.trim()),
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));

// Static uploaded photos and videos for community posts
app.use('/uploads', express.static(UPLOADS_DIR));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 80,
  standardHeaders: true,
  legacyHeaders: false,
});

app.get('/', (_req, res) => {
  res.json({
    ok: true,
    service: 'SilentSupport API Server',
    health: '/api/health',
    stats: '/api/stats/live',
  });
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'silent-support-backend',
    adminEmail: config.adminEmail,
    emailProvider: config.emailProvider,
    brevoConfigured: Boolean(config.brevoApiKey),
    smtpConfigured: Boolean(config.smtp.host && config.smtp.user && config.smtp.pass),
    jwtAutoReady: Boolean(config.jwtSecret),
  });
});

app.get('/api/stats/live', async (_req, res, next) => {
  try {
    const now = new Date();
    const [verifiedDoctors, publishedPosts, activeMoodNotes, sessionsBooked, chatMessages, postDocs] =
      await Promise.all([
        User.countDocuments({ role: 'doctor', isDoctorVerified: true, isSuspended: false }),
        ForumPost.countDocuments({ status: 'published' }),
        MoodNote.countDocuments({ expiresAt: { $gt: now } }),
        SessionBooking.countDocuments(),
        ChatMessage.countDocuments(),
        ForumPost.find({ status: 'published' }).select('replies likes').lean(),
      ]);

    const totalComments = postDocs.reduce((acc, p) => acc + (p.replies?.length || 0), 0);
    const totalReactions = postDocs.reduce((acc, p) => acc + (p.likes?.length || 0), 0);

    res.json({
      verifiedDoctors,
      publishedPosts,
      totalComments,
      totalReactions,
      activeMoodNotes,
      sessionsBooked,
      chatMessages,
      serverTime: now.toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/posts', postsRoutes);
app.use('/api/moods', moodsRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/sessions', sessionsRoutes);
app.use('/api/admin', adminRoutes);

app.use(errorHandler);

connectDatabase()
  .then(() => {
    app.listen(config.port, () => {
      console.log(`[Server] SilentSupport API running on http://localhost:${config.port}`);
    });
  })
  .catch((err) => {
    console.error('[Startup Error] Could not connect to MongoDB:', err.message);
    process.exit(1);
  });
