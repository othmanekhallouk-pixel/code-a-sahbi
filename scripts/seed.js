const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const db = require('../src/db/schema');

console.log('Seeding database...');

const adminId = uuidv4();
const managerId = uuidv4();
const consultantId = uuidv4();

const users = [
  { id: adminId, email: 'admin@4aconsulting.com', password: 'admin123', first_name: 'Sarah', last_name: 'Johnson', role: 'admin', hourly_rate: 250 },
  { id: managerId, email: 'manager@4aconsulting.com', password: 'manager123', first_name: 'Michael', last_name: 'Chen', role: 'manager', hourly_rate: 200 },
  { id: consultantId, email: 'consultant@4aconsulting.com', password: 'consultant123', first_name: 'Emily', last_name: 'Davis', role: 'consultant', hourly_rate: 150 },
];

const insertUser = db.prepare(`
  INSERT OR IGNORE INTO users (id, email, password_hash, first_name, last_name, role, hourly_rate)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);

for (const u of users) {
  insertUser.run(u.id, u.email, bcrypt.hashSync(u.password, 10), u.first_name, u.last_name, u.role, u.hourly_rate);
}

const clientIds = Array.from({ length: 5 }, () => uuidv4());
const clients = [
  { id: clientIds[0], company_name: 'Oakridge Manufacturing', contact_name: 'Robert Williams', email: 'robert@oakridge.com', phone: '555-0101', industry: 'Manufacturing', city: 'Denver', state: 'CO', status: 'active' },
  { id: clientIds[1], company_name: 'Summit Healthcare Group', contact_name: 'Dr. Lisa Park', email: 'lpark@summitmed.com', phone: '555-0102', industry: 'Healthcare', city: 'Austin', state: 'TX', status: 'active' },
  { id: clientIds[2], company_name: 'Brightpath Technologies', contact_name: 'James Morrison', email: 'james@brightpath.io', phone: '555-0103', industry: 'Technology', city: 'Seattle', state: 'WA', status: 'active' },
  { id: clientIds[3], company_name: 'Greenfield Restaurants LLC', contact_name: 'Maria Garcia', email: 'maria@greenfieldfood.com', phone: '555-0104', industry: 'Food & Beverage', city: 'Chicago', state: 'IL', status: 'active' },
  { id: clientIds[4], company_name: 'Horizon Real Estate', contact_name: 'David Thompson', email: 'david@horizonre.com', phone: '555-0105', industry: 'Real Estate', city: 'Miami', state: 'FL', status: 'prospect' },
];

const insertClient = db.prepare(`
  INSERT OR IGNORE INTO clients (id, company_name, contact_name, email, phone, industry, city, state, status)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

for (const c of clients) {
  insertClient.run(c.id, c.company_name, c.contact_name, c.email, c.phone, c.industry, c.city, c.state, c.status);
}

const engagementIds = Array.from({ length: 6 }, () => uuidv4());
const engagements = [
  { id: engagementIds[0], client_id: clientIds[0], assigned_to: managerId, title: 'Annual Tax Return 2025', service_type: 'tax_preparation', status: 'in_progress', priority: 'high', budget: 15000, start_date: '2026-01-15', due_date: '2026-04-15' },
  { id: engagementIds[1], client_id: clientIds[1], assigned_to: consultantId, title: 'Q4 Financial Audit', service_type: 'audit', status: 'in_progress', priority: 'high', budget: 25000, start_date: '2026-01-10', due_date: '2026-03-31' },
  { id: engagementIds[2], client_id: clientIds[2], assigned_to: consultantId, title: 'Monthly Bookkeeping', service_type: 'bookkeeping', status: 'in_progress', priority: 'medium', budget: 3000, start_date: '2026-01-01', due_date: '2026-12-31' },
  { id: engagementIds[3], client_id: clientIds[3], assigned_to: managerId, title: 'Payroll Setup & Processing', service_type: 'payroll', status: 'pending', priority: 'medium', budget: 8000, start_date: '2026-02-01', due_date: '2026-03-15' },
  { id: engagementIds[4], client_id: clientIds[0], assigned_to: adminId, title: 'Tax Planning Strategy 2026', service_type: 'tax_planning', status: 'pending', priority: 'low', budget: 5000, start_date: '2026-03-01', due_date: '2026-06-30' },
  { id: engagementIds[5], client_id: clientIds[1], assigned_to: managerId, title: 'Compliance Review', service_type: 'compliance', status: 'review', priority: 'urgent', budget: 12000, start_date: '2026-01-05', due_date: '2026-02-28' },
];

const insertEngagement = db.prepare(`
  INSERT OR IGNORE INTO engagements (id, client_id, assigned_to, title, service_type, status, priority, budget, start_date, due_date)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

for (const e of engagements) {
  insertEngagement.run(e.id, e.client_id, e.assigned_to, e.title, e.service_type, e.status, e.priority, e.budget, e.start_date, e.due_date);
}

const timeEntries = [
  { engagement_id: engagementIds[0], user_id: managerId, date: '2026-02-10', hours: 4, description: 'Reviewed financial statements', rate: 200 },
  { engagement_id: engagementIds[0], user_id: managerId, date: '2026-02-11', hours: 6, description: 'Prepared Schedule C', rate: 200 },
  { engagement_id: engagementIds[0], user_id: managerId, date: '2026-02-12', hours: 3, description: 'State tax return preparation', rate: 200 },
  { engagement_id: engagementIds[1], user_id: consultantId, date: '2026-02-10', hours: 8, description: 'Fieldwork - revenue testing', rate: 150 },
  { engagement_id: engagementIds[1], user_id: consultantId, date: '2026-02-11', hours: 7, description: 'Fieldwork - expense sampling', rate: 150 },
  { engagement_id: engagementIds[1], user_id: consultantId, date: '2026-02-12', hours: 5, description: 'Accounts receivable confirmation', rate: 150 },
  { engagement_id: engagementIds[2], user_id: consultantId, date: '2026-02-14', hours: 3, description: 'Monthly reconciliation', rate: 150 },
  { engagement_id: engagementIds[2], user_id: consultantId, date: '2026-02-15', hours: 2, description: 'Journal entries', rate: 150 },
  { engagement_id: engagementIds[5], user_id: managerId, date: '2026-02-13', hours: 5, description: 'Compliance checklist review', rate: 200 },
  { engagement_id: engagementIds[5], user_id: adminId, date: '2026-02-13', hours: 3, description: 'Management review meeting', rate: 250 },
];

const insertTime = db.prepare(`
  INSERT INTO time_entries (id, engagement_id, user_id, date, hours, description, billable, rate)
  VALUES (?, ?, ?, ?, ?, ?, 1, ?)
`);

for (const t of timeEntries) {
  insertTime.run(uuidv4(), t.engagement_id, t.user_id, t.date, t.hours, t.description, t.rate);
}

const inv1Id = uuidv4();
const inv2Id = uuidv4();

db.prepare(`
  INSERT INTO invoices (id, invoice_number, client_id, engagement_id, issue_date, due_date, subtotal, tax_rate, tax_amount, total, amount_paid, status)
  VALUES (?, 'INV-2026-0001', ?, ?, '2026-01-31', '2026-03-02', 5000, 0, 0, 5000, 5000, 'paid')
`).run(inv1Id, clientIds[0], engagementIds[0]);

db.prepare(`
  INSERT INTO invoice_items (id, invoice_id, description, quantity, unit_price, amount)
  VALUES (?, ?, 'Tax preparation services - January', 1, 5000, 5000)
`).run(uuidv4(), inv1Id);

db.prepare(`
  INSERT INTO invoices (id, invoice_number, client_id, engagement_id, issue_date, due_date, subtotal, tax_rate, tax_amount, total, amount_paid, status)
  VALUES (?, 'INV-2026-0002', ?, ?, '2026-02-15', '2026-03-17', 3750, 0, 0, 3750, 0, 'sent')
`).run(inv2Id, clientIds[1], engagementIds[1]);

db.prepare(`
  INSERT INTO invoice_items (id, invoice_id, description, quantity, unit_price, amount)
  VALUES (?, ?, 'Audit fieldwork - February', 25, 150, 3750)
`).run(uuidv4(), inv2Id);

console.log('Database seeded successfully!');
console.log('Users created:');
for (const u of users) {
  console.log(`  ${u.role}: ${u.email} / ${u.password}`);
}
console.log(`\nClients: ${clients.length}`);
console.log(`Engagements: ${engagements.length}`);
console.log(`Time entries: ${timeEntries.length}`);
console.log(`Invoices: 2`);
