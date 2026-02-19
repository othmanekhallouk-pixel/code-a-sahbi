const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db/schema');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

router.get('/', (req, res) => {
  const { status, client_id, assigned_to, service_type, priority, page = 1, limit = 25 } = req.query;
  let sql = `
    SELECT e.*, c.company_name as client_name,
      u.first_name || ' ' || u.last_name as assignee_name
    FROM engagements e
    LEFT JOIN clients c ON e.client_id = c.id
    LEFT JOIN users u ON e.assigned_to = u.id
    WHERE 1=1
  `;
  const params = [];

  if (status) { sql += ' AND e.status = ?'; params.push(status); }
  if (client_id) { sql += ' AND e.client_id = ?'; params.push(client_id); }
  if (assigned_to) { sql += ' AND e.assigned_to = ?'; params.push(assigned_to); }
  if (service_type) { sql += ' AND e.service_type = ?'; params.push(service_type); }
  if (priority) { sql += ' AND e.priority = ?'; params.push(priority); }

  const countSql = sql.replace(/SELECT e\.\*.*?FROM/, 'SELECT COUNT(*) as count FROM');
  const { count } = db.prepare(countSql).get(...params);

  sql += ' ORDER BY e.due_date ASC NULLS LAST, e.created_at DESC LIMIT ? OFFSET ?';
  params.push(Number(limit), (Number(page) - 1) * Number(limit));

  const engagements = db.prepare(sql).all(...params);
  res.json({ data: engagements, total: count, page: Number(page), limit: Number(limit) });
});

router.get('/:id', (req, res) => {
  const engagement = db.prepare(`
    SELECT e.*, c.company_name as client_name,
      u.first_name || ' ' || u.last_name as assignee_name
    FROM engagements e
    LEFT JOIN clients c ON e.client_id = c.id
    LEFT JOIN users u ON e.assigned_to = u.id
    WHERE e.id = ?
  `).get(req.params.id);

  if (!engagement) return res.status(404).json({ error: 'Engagement not found' });

  const time_entries = db.prepare(`
    SELECT t.*, u.first_name || ' ' || u.last_name as user_name
    FROM time_entries t
    LEFT JOIN users u ON t.user_id = u.id
    WHERE t.engagement_id = ?
    ORDER BY t.date DESC
  `).all(req.params.id);

  const total_hours = time_entries.reduce((sum, t) => sum + t.hours, 0);
  const total_billed = time_entries.filter(t => t.billable).reduce((sum, t) => sum + t.hours * t.rate, 0);

  res.json({ ...engagement, time_entries, total_hours, total_billed });
});

router.post('/', (req, res) => {
  const { client_id, assigned_to, title, description, service_type, status, priority, budget, start_date, due_date } = req.body;

  if (!client_id || !title || !service_type) {
    return res.status(400).json({ error: 'Client, title, and service type are required' });
  }

  const client = db.prepare('SELECT id FROM clients WHERE id = ?').get(client_id);
  if (!client) return res.status(400).json({ error: 'Client not found' });

  const id = uuidv4();
  db.prepare(`
    INSERT INTO engagements (id, client_id, assigned_to, title, description, service_type, status, priority, budget, start_date, due_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, client_id, assigned_to || null, title, description || null, service_type, status || 'pending', priority || 'medium', budget || 0, start_date || null, due_date || null);

  const engagement = db.prepare('SELECT * FROM engagements WHERE id = ?').get(id);
  res.status(201).json(engagement);
});

router.put('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM engagements WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Engagement not found' });

  const fields = ['client_id', 'assigned_to', 'title', 'description', 'service_type', 'status', 'priority', 'budget', 'start_date', 'due_date', 'completed_date'];
  const updates = [];
  const values = [];

  for (const field of fields) {
    if (req.body[field] !== undefined) {
      updates.push(`${field} = ?`);
      values.push(req.body[field]);
    }
  }

  if (req.body.status === 'completed' && !req.body.completed_date) {
    updates.push("completed_date = datetime('now')");
  }

  if (updates.length === 0) return res.status(400).json({ error: 'No fields to update' });

  updates.push("updated_at = datetime('now')");
  values.push(req.params.id);

  db.prepare(`UPDATE engagements SET ${updates.join(', ')} WHERE id = ?`).run(...values);
  const engagement = db.prepare('SELECT * FROM engagements WHERE id = ?').get(req.params.id);
  res.json(engagement);
});

router.delete('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM engagements WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Engagement not found' });

  db.prepare('DELETE FROM engagements WHERE id = ?').run(req.params.id);
  res.json({ message: 'Engagement deleted successfully' });
});

module.exports = router;
