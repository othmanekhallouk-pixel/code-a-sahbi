const express = require('express');
const db = require('../db/schema');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

router.get('/dashboard', (req, res) => {
  const totalClients = db.prepare("SELECT COUNT(*) as count FROM clients WHERE status = 'active'").get().count;
  const totalEngagements = db.prepare("SELECT COUNT(*) as count FROM engagements WHERE status NOT IN ('completed','cancelled')").get().count;
  const completedEngagements = db.prepare("SELECT COUNT(*) as count FROM engagements WHERE status = 'completed'").get().count;

  const revenueData = db.prepare(`
    SELECT
      COALESCE(SUM(CASE WHEN status = 'paid' THEN total ELSE 0 END), 0) as total_collected,
      COALESCE(SUM(CASE WHEN status IN ('sent','partial','overdue') THEN total - amount_paid ELSE 0 END), 0) as outstanding,
      COALESCE(SUM(CASE WHEN status = 'overdue' THEN total - amount_paid ELSE 0 END), 0) as overdue
    FROM invoices
  `).get();

  const thisMonth = new Date().toISOString().slice(0, 7);
  const monthlyHours = db.prepare(`
    SELECT COALESCE(SUM(hours), 0) as total_hours,
      COALESCE(SUM(CASE WHEN billable = 1 THEN hours * rate ELSE 0 END), 0) as billable_amount
    FROM time_entries
    WHERE date LIKE ?
  `).get(`${thisMonth}%`);

  const upcomingDeadlines = db.prepare(`
    SELECT e.*, c.company_name as client_name
    FROM engagements e
    LEFT JOIN clients c ON e.client_id = c.id
    WHERE e.status NOT IN ('completed','cancelled')
      AND e.due_date IS NOT NULL
      AND e.due_date >= date('now')
    ORDER BY e.due_date ASC
    LIMIT 5
  `).all();

  const recentActivity = db.prepare(`
    SELECT 'time_entry' as type, t.created_at, t.description,
      e.title as engagement_title, u.first_name || ' ' || u.last_name as user_name
    FROM time_entries t
    LEFT JOIN engagements e ON t.engagement_id = e.id
    LEFT JOIN users u ON t.user_id = u.id
    ORDER BY t.created_at DESC LIMIT 10
  `).all();

  const engagementsByStatus = db.prepare(`
    SELECT status, COUNT(*) as count FROM engagements GROUP BY status
  `).all();

  const engagementsByType = db.prepare(`
    SELECT service_type, COUNT(*) as count FROM engagements GROUP BY service_type
  `).all();

  res.json({
    summary: {
      total_clients: totalClients,
      active_engagements: totalEngagements,
      completed_engagements: completedEngagements,
      ...revenueData,
      monthly_hours: monthlyHours.total_hours,
      monthly_billable: monthlyHours.billable_amount
    },
    upcoming_deadlines: upcomingDeadlines,
    recent_activity: recentActivity,
    engagements_by_status: engagementsByStatus,
    engagements_by_type: engagementsByType
  });
});

router.get('/revenue', (req, res) => {
  const { period = '12' } = req.query;
  const months = parseInt(period);

  const monthly = db.prepare(`
    SELECT
      substr(issue_date, 1, 7) as month,
      COUNT(*) as invoice_count,
      SUM(total) as total_invoiced,
      SUM(amount_paid) as total_collected
    FROM invoices
    WHERE issue_date >= date('now', ?)
    GROUP BY substr(issue_date, 1, 7)
    ORDER BY month
  `).all(`-${months} months`);

  const byClient = db.prepare(`
    SELECT c.company_name, SUM(i.total) as total_revenue, COUNT(i.id) as invoice_count
    FROM invoices i
    LEFT JOIN clients c ON i.client_id = c.id
    WHERE i.issue_date >= date('now', ?)
    GROUP BY i.client_id
    ORDER BY total_revenue DESC
    LIMIT 10
  `).all(`-${months} months`);

  const byService = db.prepare(`
    SELECT e.service_type, SUM(i.total) as total_revenue
    FROM invoices i
    LEFT JOIN engagements e ON i.engagement_id = e.id
    WHERE i.issue_date >= date('now', ?)
    GROUP BY e.service_type
    ORDER BY total_revenue DESC
  `).all(`-${months} months`);

  res.json({ monthly, by_client: byClient, by_service: byService });
});

router.get('/utilization', (req, res) => {
  const { start_date, end_date } = req.query;
  const start = start_date || new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0];
  const end = end_date || new Date().toISOString().split('T')[0];

  const byUser = db.prepare(`
    SELECT u.first_name || ' ' || u.last_name as name,
      SUM(t.hours) as total_hours,
      SUM(CASE WHEN t.billable = 1 THEN t.hours ELSE 0 END) as billable_hours,
      SUM(CASE WHEN t.billable = 1 THEN t.hours * t.rate ELSE 0 END) as revenue
    FROM time_entries t
    LEFT JOIN users u ON t.user_id = u.id
    WHERE t.date BETWEEN ? AND ?
    GROUP BY t.user_id
    ORDER BY total_hours DESC
  `).all(start, end);

  const daily = db.prepare(`
    SELECT date, SUM(hours) as total_hours,
      SUM(CASE WHEN billable = 1 THEN hours ELSE 0 END) as billable_hours
    FROM time_entries
    WHERE date BETWEEN ? AND ?
    GROUP BY date
    ORDER BY date
  `).all(start, end);

  res.json({ by_user: byUser, daily });
});

module.exports = router;
