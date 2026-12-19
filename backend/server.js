import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import messageRoutes from './routes/messages.js';
import ownerRoutes from './routes/owner.js';

import dns from "node:dns";

dns.setServers(["1.1.1.1", "8.8.8.8"]);

const PORT = process.env.PORT || 5000;
const { MONGODB_URI } = process.env;

if (!MONGODB_URI) {
  console.error('MONGODB_URI is missing. Copy .env.example to .env and fill it in.');
  process.exit(1);
}
if (!process.env.OWNER_PASSCODE) {
  console.warn('OWNER_PASSCODE is missing. The /owner page will not open until it is set.');
}

/* ---------- App ---------- */

const app = express();
app.disable('x-powered-by');
// Render sits behind a proxy. One trusted hop means visitors cannot fake their address
// to get around the rate limits.
app.set('trust proxy', 1);

const allowedOrigins = new Set(
  ['http://localhost:3000', ...(process.env.FRONTEND_URL || '').split(',')]
    .map((url) => url.trim().replace(/\/+$/, ''))
    .filter(Boolean)
);

app.use(
  cors({
    origin: (origin, done) => done(null, !origin || allowedOrigins.has(origin)),
    methods: ['GET', 'POST'],
    exposedHeaders: ['X-Server-Time'],
    maxAge: 86400,
  })
);
app.use(express.json({ limit: '10kb' }));
app.use('/api', (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  // Lets the countdown stay right even when a visitor's clock is wrong.
  res.set('X-Server-Time', String(Date.now()));
  next();
});

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

app.use('/api', (_req, res, next) => {
  if (mongoose.connection.readyState === 1) return next();
  res.status(503).json({ error: 'The database is still connecting. Try again in a moment.' });
});

app.use('/api/messages', messageRoutes);
app.use('/api/owner', ownerRoutes);

app.use((_req, res) => res.status(404).json({ error: 'Not found.' }));

app.use((err, _req, res, _next) => {
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'That message is too long.' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'The request was not valid JSON.' });
  console.error('Request failed:', err);
  res.status(500).json({ error: 'Something went wrong on the server. Try again.' });
});

/* ---------- Database ---------- */

mongoose.set('bufferCommands', false);
mongoose.connection.on('connected', () => console.log('MongoDB connected'));
mongoose.connection.on('disconnected', () => console.warn('MongoDB disconnected'));
mongoose.connection.on('error', (err) => console.error('MongoDB error:', err.message));

async function connectWithRetry(attempt = 1) {
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 10_000 });
  } catch (err) {
    const wait = Math.min(30, 2 ** attempt);
    console.error(`MongoDB connection failed (attempt ${attempt}): ${err.message}`);
    console.error(`Retrying in ${wait}s. If this repeats, check MONGODB_URI and Atlas > Network Access.`);
    setTimeout(() => connectWithRetry(attempt + 1), wait * 1000);
  }
}

const server = app.listen(PORT, () => console.log(`API listening on port ${PORT}`));
connectWithRetry();

process.on('SIGTERM', () => {
  server.close(async () => {
    await mongoose.disconnect();
    process.exit(0);
  });
});
