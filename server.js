require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL && process.env.DATABASE_URL.includes('railway')
    ? { rejectUnauthorized: false }
    : false,
});

// Three PINs, all full read/write access — this is a small standalone
// tool for the COO panel, not a role-restricted system like the other
// panels. Separate env vars from task-dashboard-backend on purpose:
// this service has its own Railway env, nothing is shared.
const COO_PIN = process.env.COO_PIN || '4001';
const OWNER_PIN = process.env.OWNER_PIN || '0000';
const EVGENIYA_PIN = process.env.EVGENIYA_PIN || '3333';

function resolveRole(pin) {
  if (pin === COO_PIN) return 'coo';
  if (pin === OWNER_PIN) return 'owner';
  if (pin === EVGENIYA_PIN) return 'evgeniya';
  return null;
}

function requireAuth(req, res, next) {
  const pin = req.header('x-pin');
  const role = resolveRole(pin);
  if (!role) return res.status(401).json({ error: 'invalid_pin' });
  req.role = role;
  next();
}

app.post('/api/login', (req, res) => {
  const { pin } = req.body;
  const role = resolveRole(pin);
  if (!role) return res.status(401).json({ error: 'invalid_pin' });
  res.json({ role });
});

// --- daily tasks ---
app.get('/api/daily-tasks', requireAuth, async (req, res) => {
  const r = await pool.query('SELECT * FROM coo_daily_tasks ORDER BY created_at ASC');
  res.json(r.rows);
});

app.post('/api/daily-tasks', requireAuth, async (req, res) => {
  const { text } = req.body;
  if (!text || !text.trim()) return res.status(400).json({ error: 'text_required' });
  const r = await pool.query(
    'INSERT INTO coo_daily_tasks (text, done) VALUES ($1, false) RETURNING *',
    [text.trim()]
  );
  res.json(r.rows[0]);
});

app.patch('/api/daily-tasks/:id', requireAuth, async (req, res) => {
  const { done, text, completed_at } = req.body;
  if (text !== undefined && !text.trim()) return res.status(400).json({ error: 'text_required' });
  const r = await pool.query(
    `UPDATE coo_daily_tasks SET
       text = COALESCE($1, text),
       done = COALESCE($2, done),
       completed_at = CASE
         WHEN $4 THEN $3
         WHEN $2 IS NULL THEN completed_at
         WHEN $2 THEN COALESCE(completed_at, now())
         ELSE NULL
       END
     WHERE id = $5 RETURNING *`,
    [
      text !== undefined ? text.trim() : null,
      done !== undefined ? !!done : null,
      completed_at || null,
      completed_at !== undefined,
      req.params.id,
    ]
  );
  if (!r.rows[0]) return res.status(404).json({ error: 'not_found' });
  res.json(r.rows[0]);
});

app.delete('/api/daily-tasks/:id', requireAuth, async (req, res) => {
  await pool.query('DELETE FROM coo_daily_tasks WHERE id = $1', [req.params.id]);
  res.json({ ok: true });
});

// --- assigned tasks (time-tracked, with report/notes) ---
app.get('/api/assigned-tasks', requireAuth, async (req, res) => {
  const r = await pool.query('SELECT * FROM coo_assigned_tasks ORDER BY created_at DESC');
  res.json(r.rows);
});

app.post('/api/assigned-tasks', requireAuth, async (req, res) => {
  const { title, from_user } = req.body;
  if (!title || !title.trim()) return res.status(400).json({ error: 'title_required' });
  const r = await pool.query(
    `INSERT INTO coo_assigned_tasks (title, from_user, status) VALUES ($1,$2,'queued') RETURNING *`,
    [title.trim(), from_user || null]
  );
  res.json(r.rows[0]);
});

// status transitions auto-stamp started_at/finished_at unless an explicit
// override is passed (backdating). report is editable regardless of status.
app.patch('/api/assigned-tasks/:id', requireAuth, async (req, res) => {
  const { status, title, from_user, started_at, finished_at, report } = req.body;
  if (status !== undefined && !['queued', 'active', 'done'].includes(status)) {
    return res.status(400).json({ error: 'invalid_status' });
  }
  const r = await pool.query(
    `UPDATE coo_assigned_tasks SET
       title = COALESCE($1, title),
       from_user = COALESCE($2, from_user),
       status = COALESCE($3, status),
       started_at = CASE
         WHEN $5 THEN $4
         WHEN $3 = 'active' AND started_at IS NULL THEN now()
         ELSE started_at
       END,
       finished_at = CASE
         WHEN $7 THEN $6
         WHEN $3 = 'done' THEN now()
         ELSE finished_at
       END,
       report = COALESCE($9, report)
     WHERE id = $8 RETURNING *`,
    [
      title !== undefined ? title.trim() : null,
      from_user !== undefined ? from_user : null,
      status || null,
      started_at || null,
      started_at !== undefined,
      finished_at || null,
      finished_at !== undefined,
      req.params.id,
      report !== undefined ? report : null,
    ]
  );
  if (!r.rows[0]) return res.status(404).json({ error: 'not_found' });
  res.json(r.rows[0]);
});

app.delete('/api/assigned-tasks/:id', requireAuth, async (req, res) => {
  await pool.query('DELETE FROM coo_assigned_tasks WHERE id = $1', [req.params.id]);
  res.json({ ok: true });
});

app.get('/api/health', (req, res) => res.json({ ok: true }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`ikorka-coo-backend running on port ${PORT}`));
