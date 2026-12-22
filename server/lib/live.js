/**
 * Live chat. Browsers keep one GET /api/stream open and new messages are
 * pushed down it. Senders and readers can be on different server instances, so
 * each instance with an open stream asks the database for new messages:
 * one small query for everybody connected to it.
 */
import { Message, Meta, Session } from '../models.js';
import { ApiError } from './errors.js';
import { limit } from './rateLimit.js';
import { messageView } from './present.js';
import { config } from '../config.js';

const CHECK_MS = 700;
const OVERLAP_MS = 10000;   // messages can be saved slightly out of order; `sent` skips repeats
const BEAT_MS = 15000;
const LIFE_MS = 280000;     // Vercel stops a function after 300 s; the browser reconnects by itself
const COUNT_MS = 60000;
/**
 * Vercel's free plan pauses the whole site after 360 GB-hours of memory a month,
 * and an instance with an open stream uses 2 GB. Live chat may take two thirds;
 * after that, pages go back to checking every few seconds until next month.
 */
const MONTHLY_MINUTES = 120 * 60;

const listeners = new Map(); // user id -> Set of functions that write to a browser
const sent = new Map();      // message id -> timestamp
let running = false, countedAt = 0;

const budgetId = () => 'live-' + new Date().toISOString().slice(0, 7);

async function check() {
  const ids = [...listeners.keys()];
  const since = Date.now() - OVERLAP_MS;
  const list = await Message.find({ timestamp: { $gt: new Date(since) }, $or: [{ receiverId: { $in: ids } }, { senderId: { $in: ids } }] }).sort({ timestamp: 1 }).lean();
  for (const [id, at] of sent) if (at < since) sent.delete(id);
  for (const m of list) {
    if (sent.has(m._id)) continue;
    sent.set(m._id, +m.timestamp);
    const view = messageView(m);
    for (const who of new Set([m.senderId, m.receiverId])) (listeners.get(who) || []).forEach((write) => write(view));
  }
  if (config.onVercel && Date.now() - countedAt > COUNT_MS) {
    countedAt = Date.now();
    await Meta.updateOne({ _id: budgetId() }, { $inc: { minutes: 1 } }, { upsert: true });
  }
}

async function run() {
  if (running) return;
  running = true;
  while (listeners.size) {
    await check().catch((err) => console.error('[live]', err.message));
    await new Promise((r) => setTimeout(r, CHECK_MS));
  }
  running = false;
}

function join(userId, write) {
  if (!listeners.has(userId)) listeners.set(userId, new Set());
  listeners.get(userId).add(write);
  run();
  return () => {
    const set = listeners.get(userId);
    if (set && set.delete(write) && !set.size) listeners.delete(userId);
  };
}

/** GET /api/stream as server-sent events: "ready" once, "beat" now and then, and a plain event per message. */
export async function stream(req, res) {
  await limit('stream', req.user._id, 300, 600000);
  const used = config.onVercel && await Meta.findById(budgetId()).lean();
  if (used && used.minutes >= MONTHLY_MINUTES) throw new ApiError(503, 'live_paused', 'Live messages are paused until next month.');

  res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store, no-transform', 'X-Accel-Buffering': 'no' });
  const send = (text) => { if (!res.writableEnded && !res.destroyed) res.write(text); };
  send('retry: 2000\nevent: ready\ndata: 1\n\n');
  const leave = join(req.user._id, (m) => send('data: ' + JSON.stringify(m) + '\n\n'));
  const beat = setInterval(async () => {
    const valid = await Session.exists({ _id: req.sessionId }).catch(() => true);
    if (valid) send('event: beat\ndata: 1\n\n'); else res.end(); // logged out or password changed elsewhere
  }, BEAT_MS);
  const life = setTimeout(() => res.end(), LIFE_MS);
  res.on('close', () => { leave(); clearInterval(beat); clearTimeout(life); });
}
