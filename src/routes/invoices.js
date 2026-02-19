const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db/schema');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

function generateInvoiceNumber() {
  const year = new Date().getFullYear();
  const last = db.prepare("SELECT invoice_number FROM invoices WHERE invoice_number LIKE ? ORDER BY invoice_number DESC LIMIT 1")
    .get(`INV-${year}-%`);
  if (!last) return `INV-${year}-0001`;
  const num = parseInt(last.invoice_number.split('-')[2]) + 1;
  return `INV-${year}-${String(num).padStart(4, '0')}`;
}

router.get('/', (req, res) => {
  const { status, client_id, start_date, end_date, page = 1, limit = 25 } = req.query;
  let sql = `
    SELECT i.*, c.company_name as client_name
    FROM invoices i
    LEFT JOIN clients c ON i.client_id = c.id
    WHERE 1=1
  `;
  const params = [];

  if (status) { sql += ' AND i.status = ?'; params.push(status); }
  if (client_id) { sql += ' AND i.client_id = ?'; params.push(client_id); }
  if (start_date) { sql += ' AND i.issue_date >= ?'; params.push(start_date); }
  if (end_date) { sql += ' AND i.issue_date <= ?'; params.push(end_date); }

  const countSql = sql.replace(/SELECT i\.\*.*?FROM/, 'SELECT COUNT(*) as count FROM');
  const { count } = db.prepare(countSql).get(...params);

  sql += ' ORDER BY i.issue_date DESC LIMIT ? OFFSET ?';
  params.push(Number(limit), (Number(page) - 1) * Number(limit));

  const invoices = db.prepare(sql).all(...params);
  res.json({ data: invoices, total: count, page: Number(page), limit: Number(limit) });
});

router.get('/:id', (req, res) => {
  const invoice = db.prepare(`
    SELECT i.*, c.company_name as client_name, c.contact_name, c.email as client_email,
      c.address, c.city, c.state, c.zip_code
    FROM invoices i
    LEFT JOIN clients c ON i.client_id = c.id
    WHERE i.id = ?
  `).get(req.params.id);

  if (!invoice) return res.status(404).json({ error: 'Invoice not found' });

  const items = db.prepare('SELECT * FROM invoice_items WHERE invoice_id = ? ORDER BY rowid').all(req.params.id);
  res.json({ ...invoice, items });
});

router.post('/', (req, res) => {
  const { client_id, engagement_id, issue_date, due_date, items, tax_rate, notes } = req.body;

  if (!client_id || !items || items.length === 0) {
    return res.status(400).json({ error: 'Client and at least one line item are required' });
  }

  const id = uuidv4();
  const invoice_number = generateInvoiceNumber();
  const subtotal = items.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);
  const taxRate = tax_rate || 0;
  const tax_amount = subtotal * (taxRate / 100);
  const total = subtotal + tax_amount;

  const today = new Date().toISOString().split('T')[0];
  const dueDateVal = due_date || new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0];

  const insertInvoice = db.prepare(`
    INSERT INTO invoices (id, invoice_number, client_id, engagement_id, issue_date, due_date, subtotal, tax_rate, tax_amount, total, status, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?)
  `);

  const insertItem = db.prepare(`
    INSERT INTO invoice_items (id, invoice_id, description, quantity, unit_price, amount, time_entry_id)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const transaction = db.transaction(() => {
    insertInvoice.run(id, invoice_number, client_id, engagement_id || null, issue_date || today, dueDateVal, subtotal, taxRate, tax_amount, total, notes || null);

    for (const item of items) {
      insertItem.run(uuidv4(), id, item.description, item.quantity || 1, item.unit_price, (item.quantity || 1) * item.unit_price, item.time_entry_id || null);
    }
  });

  transaction();

  const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(id);
  const invoiceItems = db.prepare('SELECT * FROM invoice_items WHERE invoice_id = ?').all(id);
  res.status(201).json({ ...invoice, items: invoiceItems });
});

router.put('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM invoices WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Invoice not found' });

  const fields = ['issue_date', 'due_date', 'tax_rate', 'status', 'notes', 'amount_paid'];
  const updates = [];
  const values = [];

  for (const field of fields) {
    if (req.body[field] !== undefined) {
      updates.push(`${field} = ?`);
      values.push(req.body[field]);
    }
  }

  if (req.body.tax_rate !== undefined) {
    const newTaxAmount = existing.subtotal * (req.body.tax_rate / 100);
    updates.push('tax_amount = ?', 'total = ?');
    values.push(newTaxAmount, existing.subtotal + newTaxAmount);
  }

  if (req.body.amount_paid !== undefined && req.body.amount_paid >= existing.total) {
    updates.push("status = 'paid'");
  } else if (req.body.amount_paid !== undefined && req.body.amount_paid > 0) {
    updates.push("status = 'partial'");
  }

  if (updates.length === 0) return res.status(400).json({ error: 'No fields to update' });

  updates.push("updated_at = datetime('now')");
  values.push(req.params.id);

  db.prepare(`UPDATE invoices SET ${updates.join(', ')} WHERE id = ?`).run(...values);
  const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(req.params.id);
  res.json(invoice);
});

router.delete('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM invoices WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Invoice not found' });

  if (existing.status === 'paid') {
    return res.status(400).json({ error: 'Cannot delete a paid invoice' });
  }

  db.prepare('DELETE FROM invoices WHERE id = ?').run(req.params.id);
  res.json({ message: 'Invoice deleted successfully' });
});

router.post('/:id/generate-from-time', (req, res) => {
  const { engagement_id } = req.body;
  if (!engagement_id) return res.status(400).json({ error: 'Engagement ID is required' });

  const engagement = db.prepare(`
    SELECT e.*, c.id as client_id, c.company_name
    FROM engagements e
    LEFT JOIN clients c ON e.client_id = c.id
    WHERE e.id = ?
  `).get(engagement_id);

  if (!engagement) return res.status(404).json({ error: 'Engagement not found' });

  const entries = db.prepare(`
    SELECT t.*, u.first_name || ' ' || u.last_name as user_name
    FROM time_entries t
    LEFT JOIN users u ON t.user_id = u.id
    WHERE t.engagement_id = ? AND t.billable = 1
    ORDER BY t.date
  `).all(engagement_id);

  if (entries.length === 0) {
    return res.status(400).json({ error: 'No billable time entries found for this engagement' });
  }

  const items = entries.map(e => ({
    description: `${e.user_name} - ${e.description || engagement.title} (${e.date})`,
    quantity: e.hours,
    unit_price: e.rate,
    time_entry_id: e.id
  }));

  const id = uuidv4();
  const invoice_number = generateInvoiceNumber();
  const subtotal = items.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);
  const today = new Date().toISOString().split('T')[0];
  const dueDateVal = new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0];

  const transaction = db.transaction(() => {
    db.prepare(`
      INSERT INTO invoices (id, invoice_number, client_id, engagement_id, issue_date, due_date, subtotal, tax_rate, tax_amount, total, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0, ?, 'draft')
    `).run(id, invoice_number, engagement.client_id, engagement_id, today, dueDateVal, subtotal, subtotal);

    for (const item of items) {
      db.prepare(`
        INSERT INTO invoice_items (id, invoice_id, description, quantity, unit_price, amount, time_entry_id)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(uuidv4(), id, item.description, item.quantity, item.unit_price, item.quantity * item.unit_price, item.time_entry_id);
    }
  });

  transaction();

  const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(id);
  const invoiceItems = db.prepare('SELECT * FROM invoice_items WHERE invoice_id = ?').all(id);
  res.status(201).json({ ...invoice, items: invoiceItems });
});

module.exports = router;
