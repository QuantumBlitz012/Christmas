import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import Message, { MAX_CONTENT, MAX_NAME } from '../models/Message.js';
import { wishesUnlocked } from '../config/unlock.js';
import { toPublicTrinket } from '../utils/publicTrinket.js';
import { nextTreePosition } from '../utils/treePosition.js';
import { randomFortune } from '../data/fortunes.js';

const COLORS = {
  wish: ['#F5C542', '#D9383A'], // gold, crimson
  anonymous: ['#DCE6F2', '#A9D6F5'], // silver, frost
};

const router = Router();

const postLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 40,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'That is a lot of messages at once. Try again in a few minutes.' },
});

router.get('/', async (_req, res) => {
  // While wishes are sealed, names and text are not even read from the database.
  const fields = ['type', 'position', 'color', 'createdAt'];
  if (wishesUnlocked()) fields.push('senderName', 'content');

  const messages = await Message.find().select(fields.join(' ')).sort({ createdAt: 1 }).lean();
  res.json(messages.map(toPublicTrinket));
});

function validate(body) {
  const { type, senderName, content } = body ?? {};
  if (type !== 'wish' && type !== 'anonymous') return { error: 'Choose a wish or an unsaid message.' };

  const text = typeof content === 'string' ? content.trim() : '';
  if (!text) return { error: 'Write a message first.' };
  if (text.length > MAX_CONTENT) return { error: `Keep your message under ${MAX_CONTENT} characters.` };

  // A name sent along with an anonymous message is dropped, never stored.
  if (type === 'anonymous') return { value: { type, senderName: 'Anonymous', content: text } };

  const name = typeof senderName === 'string' ? senderName.trim() : '';
  if (!name) return { error: 'Add your name so your wish can be signed.' };
  if (name.length > MAX_NAME) return { error: `Keep your name under ${MAX_NAME} characters.` };
  return { value: { type, senderName: name, content: text } };
}

// Saves run one at a time, so two friends posting together never get the same spot.
let queue = Promise.resolve();
function saveInTurn(value) {
  const save = queue.then(async () => {
    const taken = await Message.find().select('position').lean();
    const palette = COLORS[value.type];
    return Message.create({
      ...value,
      position: nextTreePosition(taken.map((m) => m.position)),
      color: palette[Math.floor(Math.random() * palette.length)],
    });
  });
  queue = save.catch(() => {});
  return save;
}

router.post('/', postLimiter, async (req, res) => {
  const { error, value } = validate(req.body);
  if (error) return res.status(400).json({ error });

  const message = await saveInTurn(value);
  res.status(201).json({ trinket: toPublicTrinket(message), fortune: randomFortune() });
});

export default router;
