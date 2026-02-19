const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db/schema');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

router.get('/', (req, res) => {
  const { status, search, page = 1, limit = 25 } = req.query;
  let sql = 'SELECT * FROM clients WHERE 1=1';
  const params = [];

  if (status) {
    sql += ' AND status = ?';
    params.push(status);
  }
  if (search) {
    sql += ' AND (company_name LIKE ? OR contact_name LIKE ? OR email LIKE ?)';
    const term = `%${search}%`;
    params.push(term, term, term);
  }

  const countSql = sql.replace('SELECT *', 'SELECT COUNT(*) as count');
  const { count } = db.prepare(countSql).get(...params);

  sql += ' ORDER BY company_name ASC LIMIT ? OFFSET ?';
  params.push(Number(limit), (Number(page) - 1) * Number(limit));

  const clients = db.prepare(sql).all(...params);
  res.json({ data: clients, total: count, page: Number(page), limit: Number(limit) });
});

router.get('/:id', (req, res) => {
  const client = db.prepare('SELECT * FROM clients WHERE id = ?').get(req.params.id);
  if (!client) return res.status(404).json({ error: 'Client not found' });

  const engagements = db.prepare('SELECT * FROM engagements WHERE client_id = ? ORDER BY created_at DESC').all(req.params.id);
  const invoices = db.prepare('SELECT * FROM invoices WHERE client_id = ? ORDER BY issue_date DESC').all(req.params.id);

  res.json({ ...client, engagements, invoices });
});

router.post('/', (req, res) => {
  const { company_name, contact_name, email, phone, address, city, state, zip_code, industry, tax_id, notes, status } = req.body;

  if (!company_name || !contact_name) {
    return res.status(400).json({ error: 'Company name and contact name are required' });
  }

  const id = uuidv4();
  db.prepare(`
    INSERT INTO clients (id, company_name, contact_name, email, phone, address, city, state, zip_code, industry, tax_id, notes, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, company_name, contact_name, email || null, phone || null, address || null, city || null, state || null, zip_code || null, industry || null, tax_id || null, notes || null, status || 'active');

  const client = db.prepare('SELECT * FROM clients WHERE id = ?').get(id);
  res.status(201).json(client);
});

router.put('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM clients WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Client not found' });

  const fields = ['company_name', 'contact_name', 'email', 'phone', 'address', 'city', 'state', 'zip_code', 'industry', 'tax_id', 'notes', 'status'];
  const updates = [];
  const values = [];

  for (const field of fields) {
    if (req.body[field] !== undefined) {
      updates.push(`${field} = ?`);
      values.push(req.body[field]);
    }
  }

  if (updates.length === 0) return res.status(400).json({ error: 'No fields to update' });

  updates.push("updated_at = datetime('now')");
  values.push(req.params.id);

  db.prepare(`UPDATE clients SET ${updates.join(', ')} WHERE id = ?`).run(...values);
  const client = db.prepare('SELECT * FROM clients WHERE id = ?').get(req.params.id);
  res.json(client);
});

router.delete('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM clients WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Client not found' });

  db.prepare('DELETE FROM clients WHERE id = ?').run(req.params.id);
  res.json({ message: 'Client deleted successfully' });
});

module.exports = router;
