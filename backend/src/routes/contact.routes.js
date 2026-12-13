import { Router } from 'express';
import ContactMessage from '../models/ContactMessage.js';

const router = Router();

router.post('/', async (req, res, next) => {
  try {
    const name = String(req.body.name || 'Anonymous').trim();
    const email = String(req.body.email || '').trim();
    const message = String(req.body.message || '').trim();

    if (!message) {
      return res.status(400).json({ error: 'Message content is required.' });
    }

    const saved = await ContactMessage.create({ name, email, message });
    return res.status(201).json({
      id: saved._id,
      message: 'Your message has been safely received by our team.',
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
