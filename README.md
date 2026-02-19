# 4A Consulting Platform

Accounting consulting management platform for managing clients, engagements, time tracking, invoicing, and analytics.

## Features

- **Client Management** - Full CRUD for client records with company details, contacts, and status tracking
- **Engagement Tracking** - Manage consulting projects with service types, priorities, deadlines, and budgets
- **Time Tracking** - Log billable hours against engagements with automatic rate calculations
- **Invoicing & Billing** - Create invoices with line items, track payments, generate from time entries
- **Reports & Analytics** - Dashboard with KPIs, revenue charts, team utilization metrics
- **Authentication** - JWT-based auth with role-based access (admin, manager, consultant)

## Tech Stack

- **Backend**: Node.js, Express.js, SQLite (better-sqlite3)
- **Frontend**: Vanilla HTML/CSS/JavaScript (single-page application)
- **Auth**: JWT + bcrypt

## Getting Started

```bash
# Install dependencies
npm install

# Seed the database with sample data
npm run seed

# Start the server
npm start
```

The application runs at `http://localhost:3000`.

## Demo Credentials

| Role       | Email                        | Password      |
|------------|------------------------------|---------------|
| Admin      | admin@4aconsulting.com       | admin123      |
| Manager    | manager@4aconsulting.com     | manager123    |
| Consultant | consultant@4aconsulting.com  | consultant123 |

## API Endpoints

### Auth
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user

### Clients
- `GET /api/clients` - List clients (supports search, status filter, pagination)
- `GET /api/clients/:id` - Get client with engagements and invoices
- `POST /api/clients` - Create client
- `PUT /api/clients/:id` - Update client
- `DELETE /api/clients/:id` - Delete client

### Engagements
- `GET /api/engagements` - List engagements (filter by status, client, type, priority)
- `GET /api/engagements/:id` - Get engagement with time entries
- `POST /api/engagements` - Create engagement
- `PUT /api/engagements/:id` - Update engagement
- `DELETE /api/engagements/:id` - Delete engagement

### Time Entries
- `GET /api/time-entries` - List entries (filter by engagement, user, date range)
- `POST /api/time-entries` - Log time entry
- `PUT /api/time-entries/:id` - Update entry
- `DELETE /api/time-entries/:id` - Delete entry

### Invoices
- `GET /api/invoices` - List invoices (filter by status, client, date range)
- `GET /api/invoices/:id` - Get invoice with line items
- `POST /api/invoices` - Create invoice
- `PUT /api/invoices/:id` - Update invoice
- `DELETE /api/invoices/:id` - Delete invoice
- `POST /api/invoices/:id/generate-from-time` - Generate invoice from time entries

### Reports
- `GET /api/reports/dashboard` - Dashboard summary with KPIs
- `GET /api/reports/revenue` - Revenue breakdown by month, client, service
- `GET /api/reports/utilization` - Team utilization metrics

## Project Structure

```
├── server.js                 # Express app entry point
├── src/
│   ├── db/schema.js          # SQLite database schema & connection
│   ├── middleware/auth.js     # JWT authentication middleware
│   └── routes/
│       ├── auth.js           # Authentication endpoints
│       ├── clients.js        # Client CRUD
│       ├── engagements.js    # Engagement management
│       ├── time-entries.js   # Time tracking
│       ├── invoices.js       # Invoice & billing
│       └── reports.js        # Analytics & reporting
├── public/
│   ├── index.html            # SPA entry point
│   ├── css/styles.css        # Application styles
│   └── js/
│       ├── api.js            # API client
│       ├── components.js     # Shared UI components
│       ├── pages.js          # Page views
│       └── app.js            # Application router
└── scripts/seed.js           # Database seed script
```
