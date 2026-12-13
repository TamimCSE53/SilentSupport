import fs from 'node:fs/promises';
import path from 'node:path';
import { Router } from 'express';
import ForumPost from '../models/ForumPost.js';
import AdminNotification from '../models/AdminNotification.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { inferMediaType, mediaUpload, UPLOADS_DIR } from '../middleware/upload.js';
import { detectCrisis } from '../services/safetyService.js';

const router = Router();
const CATEGORIES = ['Anxiety', 'Academic Stress', 'Relationships', 'Family Issues', 'Wellness Media', 'General'];

// List posts with real-time counts per category and totals
router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const category = String(req.query.category || 'All').trim();
    const search = String(req.query.search || '').trim();
    const isAdmin = req.user?.role === 'admin';

    const baseFilter = isAdmin ? {} : { status: 'published' };
    const query = { ...baseFilter };
    if (category && category !== 'All') {
      query.category = category;
    }
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { content: { $regex: search, $options: 'i' } },
      ];
    }

    const [posts, allForStats] = await Promise.all([
      ForumPost.find(query).sort({ createdAt: -1 }).lean(),
      ForumPost.find(baseFilter).select('category replies likes viewsCount').lean(),
    ]);

    const categoryCounts = { All: allForStats.length };
    let totalComments = 0;
    let totalLikes = 0;
    let totalViews = 0;

    for (const p of allForStats) {
      categoryCounts[p.category] = (categoryCounts[p.category] || 0) + 1;
      totalComments += p.replies?.length || 0;
      totalLikes += p.likes?.length || 0;
      totalViews += p.viewsCount || 0;
    }

    res.json({
      posts,
      categoryCounts,
      stats: {
        totalPosts: allForStats.length,
        totalComments,
        totalLikes,
        totalViews,
      },
    });
  } catch (err) {
    next(err);
  }
});

// Create post with optional photo or video upload
router.post('/', requireAuth, mediaUpload.single('media'), async (req, res, next) => {
  try {
    const title = String(req.body.title || '').trim();
    const content = String(req.body.content || '').trim();
    const rawCategory = String(req.body.category || 'General').trim();
    const category = CATEGORIES.includes(rawCategory) ? rawCategory : 'General';

    let mediaType = 'none';
    let mediaUrl = String(req.body.mediaUrl || '').trim();

    if (req.file) {
      mediaType = inferMediaType(req.file.mimetype);
      mediaUrl = `/uploads/${req.file.filename}`;
    } else if (mediaUrl) {
      const requestedType = String(req.body.mediaType || '').toLowerCase();
      if (requestedType === 'image' || requestedType === 'video') {
        mediaType = requestedType;
      } else {
        mediaType = /\.(mp4|webm|mov|ogg)(\?|$)/i.test(mediaUrl) ? 'video' : 'image';
      }
    }

    if (!title || (!content && mediaType === 'none')) {
      return res.status(400).json({ error: 'Please provide a title along with text, photo, or video.' });
    }

    const crisisDetected = detectCrisis(`${title} ${content}`);
    const displayAuthor =
      req.user.role === 'doctor'
        ? req.user.fullName || req.user.pseudonym
        : req.user.role === 'admin'
          ? 'SilentSupport Admin'
          : req.user.pseudonym;

    const post = await ForumPost.create({
      authorId: req.user._id,
      authorRole: req.user.role,
      authorDoctorVerified: req.user.role === 'doctor' && Boolean(req.user.isDoctorVerified),
      pseudonym: displayAuthor,
      category,
      title,
      content,
      mediaType,
      mediaUrl,
      status: 'published',
      flagged: crisisDetected,
      crisisDetected,
      flagReason: crisisDetected ? 'Auto-flagged by safety detector' : '',
    });

    if (mediaType !== 'none' || crisisDetected) {
      await AdminNotification.create({
        type: crisisDetected ? 'crisis_alert' : 'media_post',
        title: crisisDetected ? 'Safety Alert on New Post' : `New ${mediaType.toUpperCase()} Post Published`,
        message: `${displayAuthor} posted "${title}"${mediaType !== 'none' ? ` with ${mediaType} attachment` : ''}.`,
        actorId: req.user._id,
        actorPseudonym: req.user.pseudonym,
        actorEmail: req.user.email,
        relatedId: post._id.toString(),
        meta: { mediaType, mediaUrl, category },
      });
    }

    res.status(201).json({ post, crisisDetected });
  } catch (err) {
    next(err);
  }
});

// Get single post & increment real-time view counter
router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const skipView = req.query.poll === '1';
    const post = skipView
      ? await ForumPost.findById(req.params.id).lean()
      : await ForumPost.findByIdAndUpdate(
          req.params.id,
          { $inc: { viewsCount: 1 } },
          { new: true }
        ).lean();

    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }
    if (post.status === 'hidden' && req.user?.role !== 'admin') {
      return res.status(404).json({ error: 'Post is currently hidden by administrator.' });
    }
    res.json({ post });
  } catch (err) {
    next(err);
  }
});

// Comments on community posts (available to authenticated Patients, Verified Doctors, and Admin)
async function handleAddComment(req, res, next) {
  try {
    const text = String(req.body.text || '').trim();
    if (!text) {
      return res.status(400).json({ error: 'Comment text cannot be empty.' });
    }

    const post = await ForumPost.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    if (req.user.role === 'doctor' && !req.user.isDoctorVerified) {
      return res.status(403).json({
        error: 'Your doctor profile is pending Admin verification before commenting.',
      });
    }

    const authorName =
      req.user.role === 'doctor'
        ? req.user.fullName || req.user.pseudonym
        : req.user.role === 'admin'
          ? 'SilentSupport Admin'
          : req.user.pseudonym;

    post.replies.push({
      authorId: req.user._id,
      authorRole: req.user.role,
      authorDoctorVerified: req.user.role === 'doctor' && Boolean(req.user.isDoctorVerified),
      pseudonym: authorName,
      text,
    });
    await post.save();

    res.status(201).json({ post });
  } catch (err) {
    next(err);
  }
}

router.post('/:id/reply', requireAuth, handleAddComment);
router.post('/:id/comment', requireAuth, handleAddComment);

// Delete own comment (or Admin can delete any comment)
router.delete('/:id/replies/:replyId', requireAuth, async (req, res, next) => {
  try {
    const post = await ForumPost.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }
    const reply = post.replies.id(req.params.replyId);
    if (!reply) {
      return res.status(404).json({ error: 'Comment not found.' });
    }
    const isCommentOwner = reply.authorId && reply.authorId.equals(req.user._id);
    if (req.user.role !== 'admin' && !isCommentOwner) {
      return res.status(403).json({ error: 'Forbidden. Only the author or Admin can delete this comment.' });
    }
    reply.deleteOne();
    await post.save();
    res.json({ post });
  } catch (err) {
    next(err);
  }
});

// Toggle heart/support reaction on a post
router.post('/:id/like', requireAuth, async (req, res, next) => {
  try {
    const post = await ForumPost.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }
    const userIdStr = req.user._id.toString();
    const alreadyLiked = (post.likes || []).some((id) => id.toString() === userIdStr);
    const updated = await ForumPost.findByIdAndUpdate(
      req.params.id,
      alreadyLiked
        ? { $pull: { likes: req.user._id } }
        : { $addToSet: { likes: req.user._id } },
      { new: true }
    );
    res.json({ post: updated, liked: !alreadyLiked });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/flag', optionalAuth, async (req, res, next) => {
  try {
    const reason = String(req.body.reason || 'Reported by community member').trim();
    const post = await ForumPost.findByIdAndUpdate(
      req.params.id,
      { flagged: true, flagReason: reason },
      { new: true }
    );
    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }
    res.json({ post, message: 'Post flagged for administrator review.' });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const post = await ForumPost.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }
    const isOwner = post.authorId && post.authorId.equals(req.user._id);
    if (req.user.role !== 'admin' && !isOwner) {
      return res.status(403).json({ error: 'Forbidden. Only author or Admin can delete this post.' });
    }

    if (post.mediaUrl && post.mediaUrl.startsWith('/uploads/')) {
      const localFile = path.join(UPLOADS_DIR, path.basename(post.mediaUrl));
      await fs.unlink(localFile).catch(() => {});
    }

    await post.deleteOne();
    res.json({ message: 'Post deleted.' });
  } catch (err) {
    next(err);
  }
});

export default router;
