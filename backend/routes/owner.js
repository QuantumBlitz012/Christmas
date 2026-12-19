import { createHash, timingSafeEqual } from 'node:crypto';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import Message from '../models/Message.js';

const router = Router();

// Only wrong guesses count towards the limit.
const guessLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many wrong passcodes. Wait 15 minutes, then try again.' },
});

// Hashing first gives equal-length buffers, so neither content nor length leaks through timing.
const digest = (text) => createHash('sha256').update(text).digest();
const passcodeMatches = (given, expected) => timingSafeEqual(digest(given), digest(expected));

function checkPasscode(req, res, next) {
  const expected = process.env.OWNER_PASSCODE;
  if (!expected) return res.status(503).json({ error: 'OWNER_PASSCODE is not set on the server.' });

  const given = req.body?.passcode;
  if (typeof given !== 'string' || !passcodeMatches(given, expected)) {
    return res.status(401).json({ error: 'That passcode is not right.' });
  }
  next();
}

router.post('/messages', guessLimiter, checkPasscode, async (_req, res) => {
  const messages = await Message.find()
    .select('type senderName content color createdAt')
    .sort({ createdAt: -1 })
    .lean();
  res.json({ messages });
});

export default router;
