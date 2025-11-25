import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import db from './db.js';
import { chatLocal } from './providers/local.js';
import { chatOpenAI } from './providers/openai.js';

const app = express();
const PORT = process.env.PORT || 8080;
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';
const PROVIDER = (process.env.LLM_PROVIDER || 'local').toLowerCase();

app.use(express.json());
app.use(cors());
app.use(helmet());
app.use(rateLimit({ windowMs: 60_000, max: 90 }));

const now = () => new Date().toISOString();

// JWT auth middleware
function auth(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: "Missing token" });

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
}

// REGISTER
app.post('/auth/register', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: "Missing fields" });

  const hash = await bcrypt.hash(password, 10);
  try {
    const info = db.prepare('INSERT INTO users (email, password_hash, created_at) VALUES (?, ?, ?)').run(email, hash, now());
    res.json({ id: info.lastInsertRowid, email });
  } catch {
    res.status(409).json({ error: "Email already registered" });
  }
});

// LOGIN
app.post('/auth/login', async (req, res) => {
  const { email, password } = req.body || {};
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user) return res.status(401).json({ error: "Invalid credentials" });

  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) return res.status(401).json({ error: "Invalid credentials" });

  const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token });
});

// CHAT (with auth)
app.post('/chat', auth, async (req, res) => {
  const { message, chatId } = req.body || {};
  if (!message?.trim()) return res.status(400).json({ error: "Message required" });

  let cid = chatId;
  if (!cid) {
    const info = db.prepare('INSERT INTO chats (user_id, title, created_at) VALUES (?, ?, ?)').run(req.user.id, message.slice(0, 60), now());
    cid = info.lastInsertRowid;
  }

  db.prepare('INSERT INTO messages (chat_id, role, content, created_at) VALUES (?, ?, ?, ?)').run(cid, 'user', message, now());
  const history = db.prepare('SELECT role, content FROM messages WHERE chat_id = ? ORDER BY id ASC').all(cid);

  let reply;
  try {
    reply = PROVIDER === 'openai' ? await chatOpenAI(history) : await chatLocal(history);
  } catch {
    reply = "Provider failed. Check logs.";
  }

  db.prepare('INSERT INTO messages (chat_id, role, content, created_at) VALUES (?, ?, ?, ?)').run(cid, 'assistant', reply, now());
  res.json({ chatId: cid, reply });
});

app.listen(PORT, () => console.log(`🚀 Chatbot API running on http://localhost:${PORT}`));
