const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db/schema');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

router.get('/', (req, res) => {
  const { engagement_id, user_id, start_date, end_date, billable, page = 1, limit = 50 } = req.query;
  let sql = `
    SELECT t.*, e.title as engagement_title, c.company_name as client_name,
      u.first_name || ' ' || u.last_name as user_name
    FROM time_entries t
    LEFT JOIN engagements e ON t.engagement_id = e.id
    LEFT JOIN clients c ON e.client_id = c.id
    LEFT JOIN users u ON t.user_id = u.id
    WHERE 1=1
  `;
  const params = [];

  if (engagement_id) { sql += ' AND t.engagement_id = ?'; params.push(engagement_id); }
  if (user_id) { sql += ' AND t.user_id = ?'; params.push(user_id); }
  if (start_date) { sql += ' AND t.date >= ?'; params.push(start_date); }
  if (end_date) { sql += ' AND t.date <= ?'; params.push(end_date); }
  if (billable !== undefined) { sql += ' AND t.billable = ?'; params.push(billable === 'true' ? 1 : 0); }

  const countSql = sql.replace(/SELECT t\.\*.*?FROM/, 'SELECT COUNT(*) as count FROM');
  const { count } = db.prepare(countSql).get(...params);

  sql += ' ORDER BY t.date DESC, t.created_at DESC LIMIT ? OFFSET ?';
  params.push(Number(limit), (Number(page) - 1) * Number(limit));

  const entries = db.prepare(sql).all(...params);
  const totalHours = entries.reduce((s, e) => s + e.hours, 0);
  const totalBillable = entries.filter(e => e.billable).reduce((s, e) => s + e.hours * e.rate, 0);

  res.json({ data: entries, total: count, totalHours, totalBillable, page: Number(page), limit: Number(limit) });
});

router.post('/', (req, res) => {
  const { engagement_id, date, hours, description, billable, rate } = req.body;

  if (!engagement_id || !date || !hours) {
    return res.status(400).json({ error: 'Engagement, date, and hours are required' });
  }

  const engagement = db.prepare('SELECT id FROM engagements WHERE id = ?').get(engagement_id);
  if (!engagement) return res.status(400).json({ error: 'Engagement not found' });

  const user = db.prepare('SELECT hourly_rate FROM users WHERE id = ?').get(req.user.id);
  const entryRate = rate || user.hourly_rate || 0;

  const id = uuidv4();
  db.prepare(`
    INSERT INTO time_entries (id, engagement_id, user_id, date, hours, description, billable, rate)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, engagement_id, req.user.id, date, hours, description || null, billable !== false ? 1 : 0, entryRate);

  const entry = db.prepare(`
    SELECT t.*, e.title as engagement_title
    FROM time_entries t
    LEFT JOIN engagements e ON t.engagement_id = e.id
    WHERE t.id = ?
  `).get(id);
  res.status(201).json(entry);
});

router.put('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM time_entries WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Time entry not found' });

  if (existing.user_id !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Can only edit your own time entries' });
  }

  const fields = ['engagement_id', 'date', 'hours', 'description', 'billable', 'rate'];
  const updates = [];
  const values = [];

  for (const field of fields) {
    if (req.body[field] !== undefined) {
      updates.push(`${field} = ?`);
      values.push(field === 'billable' ? (req.body[field] ? 1 : 0) : req.body[field]);
    }
  }

  if (updates.length === 0) return res.status(400).json({ error: 'No fields to update' });
  values.push(req.params.id);

  db.prepare(`UPDATE time_entries SET ${updates.join(', ')} WHERE id = ?`).run(...values);
  const entry = db.prepare('SELECT * FROM time_entries WHERE id = ?').get(req.params.id);
  res.json(entry);
});

router.delete('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM time_entries WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Time entry not found' });

  if (existing.user_id !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Can only delete your own time entries' });
  }

  db.prepare('DELETE FROM time_entries WHERE id = ?').run(req.params.id);
  res.json({ message: 'Time entry deleted successfully' });
});

module.exports = router;
