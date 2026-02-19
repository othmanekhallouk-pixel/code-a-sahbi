const Pages = {
  // ─── LOGIN ────────────────────────────────────
  login() {
    return `
      <div class="login-page">
        <div class="login-card">
          <h1>4A Consulting</h1>
          <p class="subtitle">Accounting Consulting Management Platform</p>
          <form id="login-form">
            <div class="form-group">
              <label>Email</label>
              <input type="email" class="form-control" id="login-email" placeholder="name@company.com" required>
            </div>
            <div class="form-group">
              <label>Password</label>
              <input type="password" class="form-control" id="login-password" placeholder="Enter password" required>
            </div>
            <button type="submit" class="btn btn-primary" style="width:100%;justify-content:center;margin-top:0.5rem">Sign In</button>
            <p style="text-align:center;margin-top:1rem;font-size:0.8rem;color:var(--gray-500)">
              Demo: admin@4aconsulting.com / admin123
            </p>
          </form>
        </div>
      </div>
    `;
  },

  loginInit() {
    document.getElementById('login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('login-email').value;
      const password = document.getElementById('login-password').value;
      try {
        const { user, token } = await API.login(email, password);
        API.setAuth(token, user);
        App.navigate('dashboard');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  },

  // ─── DASHBOARD ────────────────────────────────
  async dashboard() {
    try {
      const data = await API.getDashboard();
      const s = data.summary;
      const statusData = data.engagements_by_status || [];
      const maxBarVal = Math.max(...statusData.map(d => d.count), 1);

      return `
        <div class="stats-grid">
          <div class="stat-card">
            <div class="label">Active Clients</div>
            <div class="value">${s.total_clients}</div>
          </div>
          <div class="stat-card">
            <div class="label">Active Engagements</div>
            <div class="value">${s.active_engagements}</div>
          </div>
          <div class="stat-card">
            <div class="label">Revenue Collected</div>
            <div class="value">${formatCurrency(s.total_collected)}</div>
          </div>
          <div class="stat-card">
            <div class="label">Outstanding</div>
            <div class="value">${formatCurrency(s.outstanding)}</div>
          </div>
          <div class="stat-card">
            <div class="label">Monthly Hours</div>
            <div class="value">${(s.monthly_hours || 0).toFixed(1)}</div>
          </div>
          <div class="stat-card">
            <div class="label">Monthly Billable</div>
            <div class="value">${formatCurrency(s.monthly_billable)}</div>
          </div>
        </div>

        <div class="grid-2">
          <div class="card">
            <div class="card-header"><h3>Upcoming Deadlines</h3></div>
            <div class="card-body">
              ${data.upcoming_deadlines.length === 0 ? '<p style="color:var(--gray-500);font-size:0.875rem">No upcoming deadlines</p>' : ''}
              ${data.upcoming_deadlines.map(d => `
                <div class="deadline-item">
                  <div class="deadline-info">
                    <div class="title">${d.title}</div>
                    <div class="client">${d.client_name} &middot; ${badge(d.priority)}</div>
                  </div>
                  <div class="deadline-date">${formatDate(d.due_date)}</div>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="card">
            <div class="card-header"><h3>Engagements by Status</h3></div>
            <div class="card-body">
              <div class="chart-container">
                ${statusData.map(d => `
                  <div class="chart-bar" style="height:${(d.count / maxBarVal) * 100}%">
                    <span class="tooltip">${formatServiceType(d.status)}: ${d.count}</span>
                  </div>
                `).join('')}
              </div>
              <div class="chart-labels">
                ${statusData.map(d => `<span>${d.status.replace(/_/g, ' ')}</span>`).join('')}
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><h3>Recent Activity</h3></div>
          <div class="card-body">
            ${data.recent_activity.length === 0 ? '<p style="color:var(--gray-500);font-size:0.875rem">No recent activity</p>' : ''}
            ${data.recent_activity.map(a => `
              <div class="activity-item">
                <div class="activity-info">
                  <div class="title">${a.user_name} logged time on ${a.engagement_title || 'N/A'}</div>
                  <div class="detail">${a.description || ''}</div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    } catch (err) {
      return `<div class="empty-state"><h3>Error loading dashboard</h3><p>${err.message}</p></div>`;
    }
  },

  // ─── CLIENTS ──────────────────────────────────
  async clients() {
    try {
      const { data: clients } = await API.getClients();
      return `
        <div class="filters-bar">
          <div class="search-input">
            ${Icons.search}
            <input type="text" placeholder="Search clients..." id="client-search">
          </div>
          <select class="form-control" style="width:auto" id="client-status-filter">
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="prospect">Prospect</option>
          </select>
          <button class="btn btn-primary" onclick="Pages.openClientModal()">
            ${Icons.plus} Add Client
          </button>
        </div>

        <div class="card">
          <div class="table-container">
            <table>
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Contact</th>
                  <th>Email</th>
                  <th>Industry</th>
                  <th>Location</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody id="clients-table">
                ${clients.map(c => `
                  <tr data-id="${c.id}">
                    <td><strong>${c.company_name}</strong></td>
                    <td>${c.contact_name}</td>
                    <td>${c.email || '-'}</td>
                    <td>${c.industry || '-'}</td>
                    <td>${[c.city, c.state].filter(Boolean).join(', ') || '-'}</td>
                    <td>${badge(c.status)}</td>
                    <td class="actions-cell">
                      <button class="btn btn-secondary btn-sm btn-icon" onclick="event.stopPropagation(); Pages.openClientModal('${c.id}')" title="Edit">${Icons.edit}</button>
                      <button class="btn btn-danger btn-sm btn-icon" onclick="event.stopPropagation(); Pages.deleteClient('${c.id}')" title="Delete">${Icons.trash}</button>
                    </td>
                  </tr>
                `).join('')}
                ${clients.length === 0 ? '<tr><td colspan="7"><div class="empty-state">No clients found</div></td></tr>' : ''}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } catch (err) {
      return `<div class="empty-state"><h3>Error loading clients</h3><p>${err.message}</p></div>`;
    }
  },

  clientsInit() {
    const searchInput = document.getElementById('client-search');
    const statusFilter = document.getElementById('client-status-filter');
    if (searchInput) {
      let timer;
      searchInput.addEventListener('input', () => {
        clearTimeout(timer);
        timer = setTimeout(() => App.navigate('clients'), 300);
      });
    }
    if (statusFilter) {
      statusFilter.addEventListener('change', () => App.navigate('clients'));
    }
  },

  async openClientModal(id) {
    let client = {};
    if (id) {
      try { client = await API.getClient(id); } catch {}
    }
    const body = `
      <form id="client-form">
        <div class="form-row">
          <div class="form-group">
            <label>Company Name *</label>
            <input type="text" class="form-control" name="company_name" value="${client.company_name || ''}" required>
          </div>
          <div class="form-group">
            <label>Contact Name *</label>
            <input type="text" class="form-control" name="contact_name" value="${client.contact_name || ''}" required>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Email</label>
            <input type="email" class="form-control" name="email" value="${client.email || ''}">
          </div>
          <div class="form-group">
            <label>Phone</label>
            <input type="text" class="form-control" name="phone" value="${client.phone || ''}">
          </div>
        </div>
        <div class="form-group">
          <label>Address</label>
          <input type="text" class="form-control" name="address" value="${client.address || ''}">
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>City</label>
            <input type="text" class="form-control" name="city" value="${client.city || ''}">
          </div>
          <div class="form-group">
            <label>State</label>
            <input type="text" class="form-control" name="state" value="${client.state || ''}">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Industry</label>
            <input type="text" class="form-control" name="industry" value="${client.industry || ''}">
          </div>
          <div class="form-group">
            <label>Tax ID</label>
            <input type="text" class="form-control" name="tax_id" value="${client.tax_id || ''}">
          </div>
        </div>
        <div class="form-group">
          <label>Status</label>
          <select class="form-control" name="status">
            <option value="active" ${client.status === 'active' ? 'selected' : ''}>Active</option>
            <option value="inactive" ${client.status === 'inactive' ? 'selected' : ''}>Inactive</option>
            <option value="prospect" ${client.status === 'prospect' ? 'selected' : ''}>Prospect</option>
          </select>
        </div>
        <div class="form-group">
          <label>Notes</label>
          <textarea class="form-control" name="notes">${client.notes || ''}</textarea>
        </div>
      </form>
    `;
    const footer = `
      <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="Pages.saveClient('${id || ''}')">${id ? 'Update' : 'Create'} Client</button>
    `;
    openModal(id ? 'Edit Client' : 'New Client', body, footer);
  },

  async saveClient(id) {
    const form = document.getElementById('client-form');
    const data = Object.fromEntries(new FormData(form));
    try {
      if (id) {
        await API.updateClient(id, data);
        showToast('Client updated successfully');
      } else {
        await API.createClient(data);
        showToast('Client created successfully');
      }
      closeModal();
      App.navigate('clients');
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async deleteClient(id) {
    if (!confirm('Are you sure you want to delete this client?')) return;
    try {
      await API.deleteClient(id);
      showToast('Client deleted');
      App.navigate('clients');
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  // ─── ENGAGEMENTS ──────────────────────────────
  async engagements() {
    try {
      const { data: engagements } = await API.getEngagements();
      return `
        <div class="filters-bar">
          <select class="form-control" style="width:auto" id="eng-status-filter">
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="review">Review</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <select class="form-control" style="width:auto" id="eng-type-filter">
            <option value="">All Types</option>
            <option value="tax_preparation">Tax Preparation</option>
            <option value="audit">Audit</option>
            <option value="bookkeeping">Bookkeeping</option>
            <option value="payroll">Payroll</option>
            <option value="financial_consulting">Financial Consulting</option>
            <option value="tax_planning">Tax Planning</option>
            <option value="compliance">Compliance</option>
          </select>
          <button class="btn btn-primary" onclick="Pages.openEngagementModal()">
            ${Icons.plus} New Engagement
          </button>
        </div>

        <div class="card">
          <div class="table-container">
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Client</th>
                  <th>Type</th>
                  <th>Assigned To</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Due Date</th>
                  <th>Budget</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                ${engagements.map(e => `
                  <tr data-id="${e.id}" onclick="Pages.viewEngagement('${e.id}')">
                    <td><strong>${e.title}</strong></td>
                    <td>${e.client_name || '-'}</td>
                    <td>${formatServiceType(e.service_type)}</td>
                    <td>${e.assignee_name || '-'}</td>
                    <td>${badge(e.priority)}</td>
                    <td>${badge(e.status)}</td>
                    <td>${formatDate(e.due_date)}</td>
                    <td>${formatCurrency(e.budget)}</td>
                    <td class="actions-cell">
                      <button class="btn btn-secondary btn-sm btn-icon" onclick="event.stopPropagation(); Pages.openEngagementModal('${e.id}')" title="Edit">${Icons.edit}</button>
                      <button class="btn btn-danger btn-sm btn-icon" onclick="event.stopPropagation(); Pages.deleteEngagement('${e.id}')" title="Delete">${Icons.trash}</button>
                    </td>
                  </tr>
                `).join('')}
                ${engagements.length === 0 ? '<tr><td colspan="9"><div class="empty-state">No engagements found</div></td></tr>' : ''}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } catch (err) {
      return `<div class="empty-state"><h3>Error loading engagements</h3><p>${err.message}</p></div>`;
    }
  },

  async viewEngagement(id) {
    try {
      const eng = await API.getEngagement(id);
      const body = `
        <div style="margin-bottom:1rem">
          <strong>Client:</strong> ${eng.client_name || '-'}<br>
          <strong>Type:</strong> ${formatServiceType(eng.service_type)}<br>
          <strong>Status:</strong> ${badge(eng.status)} &nbsp; <strong>Priority:</strong> ${badge(eng.priority)}<br>
          <strong>Budget:</strong> ${formatCurrency(eng.budget)}<br>
          <strong>Dates:</strong> ${formatDate(eng.start_date)} - ${formatDate(eng.due_date)}<br>
          ${eng.description ? `<strong>Description:</strong> ${eng.description}` : ''}
        </div>
        <h4 style="margin-bottom:0.5rem">Time Entries (${eng.total_hours?.toFixed(1) || 0} hrs / ${formatCurrency(eng.total_billed)})</h4>
        <table style="font-size:0.8125rem">
          <thead><tr><th>Date</th><th>Person</th><th>Hours</th><th>Description</th><th>Amount</th></tr></thead>
          <tbody>
            ${(eng.time_entries || []).map(t => `
              <tr>
                <td>${formatDate(t.date)}</td>
                <td>${t.user_name || '-'}</td>
                <td>${t.hours}</td>
                <td>${t.description || '-'}</td>
                <td>${formatCurrency(t.hours * t.rate)}</td>
              </tr>
            `).join('')}
            ${(eng.time_entries || []).length === 0 ? '<tr><td colspan="5" style="color:var(--gray-500)">No time entries</td></tr>' : ''}
          </tbody>
        </table>
      `;
      openModal(eng.title, body, `<button class="btn btn-secondary" onclick="closeModal()">Close</button>`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async openEngagementModal(id) {
    let eng = {};
    if (id) {
      try { eng = await API.getEngagement(id); } catch {}
    }
    const { data: clients } = await API.getClients();
    const body = `
      <form id="engagement-form">
        <div class="form-group">
          <label>Title *</label>
          <input type="text" class="form-control" name="title" value="${eng.title || ''}" required>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Client *</label>
            <select class="form-control" name="client_id" required>
              <option value="">Select client...</option>
              ${clients.map(c => `<option value="${c.id}" ${eng.client_id === c.id ? 'selected' : ''}>${c.company_name}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label>Service Type *</label>
            <select class="form-control" name="service_type" required>
              <option value="tax_preparation" ${eng.service_type === 'tax_preparation' ? 'selected' : ''}>Tax Preparation</option>
              <option value="audit" ${eng.service_type === 'audit' ? 'selected' : ''}>Audit</option>
              <option value="bookkeeping" ${eng.service_type === 'bookkeeping' ? 'selected' : ''}>Bookkeeping</option>
              <option value="payroll" ${eng.service_type === 'payroll' ? 'selected' : ''}>Payroll</option>
              <option value="financial_consulting" ${eng.service_type === 'financial_consulting' ? 'selected' : ''}>Financial Consulting</option>
              <option value="tax_planning" ${eng.service_type === 'tax_planning' ? 'selected' : ''}>Tax Planning</option>
              <option value="compliance" ${eng.service_type === 'compliance' ? 'selected' : ''}>Compliance</option>
              <option value="other" ${eng.service_type === 'other' ? 'selected' : ''}>Other</option>
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Status</label>
            <select class="form-control" name="status">
              <option value="pending" ${eng.status === 'pending' ? 'selected' : ''}>Pending</option>
              <option value="in_progress" ${eng.status === 'in_progress' ? 'selected' : ''}>In Progress</option>
              <option value="review" ${eng.status === 'review' ? 'selected' : ''}>Review</option>
              <option value="completed" ${eng.status === 'completed' ? 'selected' : ''}>Completed</option>
              <option value="cancelled" ${eng.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
            </select>
          </div>
          <div class="form-group">
            <label>Priority</label>
            <select class="form-control" name="priority">
              <option value="low" ${eng.priority === 'low' ? 'selected' : ''}>Low</option>
              <option value="medium" ${eng.priority === 'medium' ? 'selected' : ''}>Medium</option>
              <option value="high" ${eng.priority === 'high' ? 'selected' : ''}>High</option>
              <option value="urgent" ${eng.priority === 'urgent' ? 'selected' : ''}>Urgent</option>
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Start Date</label>
            <input type="date" class="form-control" name="start_date" value="${eng.start_date || ''}">
          </div>
          <div class="form-group">
            <label>Due Date</label>
            <input type="date" class="form-control" name="due_date" value="${eng.due_date || ''}">
          </div>
        </div>
        <div class="form-group">
          <label>Budget</label>
          <input type="number" class="form-control" name="budget" value="${eng.budget || 0}" step="0.01">
        </div>
        <div class="form-group">
          <label>Description</label>
          <textarea class="form-control" name="description">${eng.description || ''}</textarea>
        </div>
      </form>
    `;
    const footer = `
      <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="Pages.saveEngagement('${id || ''}')">${id ? 'Update' : 'Create'}</button>
    `;
    openModal(id ? 'Edit Engagement' : 'New Engagement', body, footer);
  },

  async saveEngagement(id) {
    const form = document.getElementById('engagement-form');
    const data = Object.fromEntries(new FormData(form));
    data.budget = parseFloat(data.budget) || 0;
    try {
      if (id) {
        await API.updateEngagement(id, data);
        showToast('Engagement updated');
      } else {
        await API.createEngagement(data);
        showToast('Engagement created');
      }
      closeModal();
      App.navigate('engagements');
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async deleteEngagement(id) {
    if (!confirm('Delete this engagement?')) return;
    try {
      await API.deleteEngagement(id);
      showToast('Engagement deleted');
      App.navigate('engagements');
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  // ─── TIME TRACKING ────────────────────────────
  async timeTracking() {
    try {
      const { data: entries, totalHours, totalBillable } = await API.getTimeEntries();
      const { data: engagements } = await API.getEngagements();

      return `
        <div class="stats-grid" style="grid-template-columns:repeat(3,1fr)">
          <div class="stat-card">
            <div class="label">Total Hours</div>
            <div class="value">${(totalHours || 0).toFixed(1)}</div>
          </div>
          <div class="stat-card">
            <div class="label">Billable Amount</div>
            <div class="value">${formatCurrency(totalBillable)}</div>
          </div>
          <div class="stat-card">
            <div class="label">Entries</div>
            <div class="value">${entries.length}</div>
          </div>
        </div>

        <div class="filters-bar">
          <button class="btn btn-primary" onclick="Pages.openTimeEntryModal()">
            ${Icons.plus} Log Time
          </button>
        </div>

        <div class="card">
          <div class="table-container">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Engagement</th>
                  <th>Client</th>
                  <th>Hours</th>
                  <th>Rate</th>
                  <th>Amount</th>
                  <th>Billable</th>
                  <th>Description</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                ${entries.map(e => `
                  <tr>
                    <td>${formatDate(e.date)}</td>
                    <td>${e.engagement_title || '-'}</td>
                    <td>${e.client_name || '-'}</td>
                    <td><strong>${e.hours}</strong></td>
                    <td>${formatCurrency(e.rate)}/hr</td>
                    <td>${formatCurrency(e.hours * e.rate)}</td>
                    <td>${e.billable ? badge('active') : badge('inactive')}</td>
                    <td>${e.description || '-'}</td>
                    <td class="actions-cell">
                      <button class="btn btn-danger btn-sm btn-icon" onclick="Pages.deleteTimeEntry('${e.id}')" title="Delete">${Icons.trash}</button>
                    </td>
                  </tr>
                `).join('')}
                ${entries.length === 0 ? '<tr><td colspan="9"><div class="empty-state">No time entries yet</div></td></tr>' : ''}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } catch (err) {
      return `<div class="empty-state"><h3>Error loading time entries</h3><p>${err.message}</p></div>`;
    }
  },

  async openTimeEntryModal() {
    const { data: engagements } = await API.getEngagements();
    const today = new Date().toISOString().split('T')[0];

    const body = `
      <form id="time-entry-form">
        <div class="form-group">
          <label>Engagement *</label>
          <select class="form-control" name="engagement_id" required>
            <option value="">Select engagement...</option>
            ${engagements.map(e => `<option value="${e.id}">${e.title} (${e.client_name || 'No client'})</option>`).join('')}
          </select>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Date *</label>
            <input type="date" class="form-control" name="date" value="${today}" required>
          </div>
          <div class="form-group">
            <label>Hours *</label>
            <input type="number" class="form-control" name="hours" step="0.25" min="0.25" max="24" required>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Rate ($/hr)</label>
            <input type="number" class="form-control" name="rate" step="0.01" placeholder="Uses your default rate">
          </div>
          <div class="form-group">
            <label>Billable</label>
            <select class="form-control" name="billable">
              <option value="true">Yes</option>
              <option value="false">No</option>
            </select>
          </div>
        </div>
        <div class="form-group">
          <label>Description</label>
          <textarea class="form-control" name="description" placeholder="What did you work on?"></textarea>
        </div>
      </form>
    `;
    const footer = `
      <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="Pages.saveTimeEntry()">Log Time</button>
    `;
    openModal('Log Time', body, footer);
  },

  async saveTimeEntry() {
    const form = document.getElementById('time-entry-form');
    const data = Object.fromEntries(new FormData(form));
    data.hours = parseFloat(data.hours);
    data.billable = data.billable === 'true';
    if (data.rate) data.rate = parseFloat(data.rate);
    else delete data.rate;
    try {
      await API.createTimeEntry(data);
      showToast('Time entry logged');
      closeModal();
      App.navigate('time');
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async deleteTimeEntry(id) {
    if (!confirm('Delete this time entry?')) return;
    try {
      await API.deleteTimeEntry(id);
      showToast('Time entry deleted');
      App.navigate('time');
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  // ─── INVOICES ─────────────────────────────────
  async invoices() {
    try {
      const { data: invoices } = await API.getInvoices();
      const totalBilled = invoices.reduce((s, i) => s + i.total, 0);
      const totalPaid = invoices.reduce((s, i) => s + i.amount_paid, 0);
      const totalOutstanding = totalBilled - totalPaid;

      return `
        <div class="stats-grid" style="grid-template-columns:repeat(3,1fr)">
          <div class="stat-card">
            <div class="label">Total Invoiced</div>
            <div class="value">${formatCurrency(totalBilled)}</div>
          </div>
          <div class="stat-card">
            <div class="label">Total Collected</div>
            <div class="value">${formatCurrency(totalPaid)}</div>
          </div>
          <div class="stat-card">
            <div class="label">Outstanding</div>
            <div class="value">${formatCurrency(totalOutstanding)}</div>
          </div>
        </div>

        <div class="filters-bar">
          <select class="form-control" style="width:auto" id="inv-status-filter">
            <option value="">All Status</option>
            <option value="draft">Draft</option>
            <option value="sent">Sent</option>
            <option value="paid">Paid</option>
            <option value="partial">Partial</option>
            <option value="overdue">Overdue</option>
          </select>
          <button class="btn btn-primary" onclick="Pages.openInvoiceModal()">
            ${Icons.plus} New Invoice
          </button>
        </div>

        <div class="card">
          <div class="table-container">
            <table>
              <thead>
                <tr>
                  <th>Invoice #</th>
                  <th>Client</th>
                  <th>Issue Date</th>
                  <th>Due Date</th>
                  <th>Total</th>
                  <th>Paid</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                ${invoices.map(inv => `
                  <tr data-id="${inv.id}" onclick="Pages.viewInvoice('${inv.id}')">
                    <td><strong>${inv.invoice_number}</strong></td>
                    <td>${inv.client_name || '-'}</td>
                    <td>${formatDate(inv.issue_date)}</td>
                    <td>${formatDate(inv.due_date)}</td>
                    <td>${formatCurrency(inv.total)}</td>
                    <td>${formatCurrency(inv.amount_paid)}</td>
                    <td>${badge(inv.status)}</td>
                    <td class="actions-cell">
                      ${inv.status !== 'paid' ? `<button class="btn btn-success btn-sm" onclick="event.stopPropagation(); Pages.markInvoicePaid('${inv.id}', ${inv.total})">Mark Paid</button>` : ''}
                      ${inv.status === 'draft' ? `<button class="btn btn-secondary btn-sm" onclick="event.stopPropagation(); Pages.sendInvoice('${inv.id}')">Send</button>` : ''}
                      <button class="btn btn-danger btn-sm btn-icon" onclick="event.stopPropagation(); Pages.deleteInvoice('${inv.id}')" title="Delete">${Icons.trash}</button>
                    </td>
                  </tr>
                `).join('')}
                ${invoices.length === 0 ? '<tr><td colspan="8"><div class="empty-state">No invoices yet</div></td></tr>' : ''}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } catch (err) {
      return `<div class="empty-state"><h3>Error loading invoices</h3><p>${err.message}</p></div>`;
    }
  },

  async viewInvoice(id) {
    try {
      const inv = await API.getInvoice(id);
      const body = `
        <div style="margin-bottom:1rem">
          <strong>Invoice:</strong> ${inv.invoice_number}<br>
          <strong>Client:</strong> ${inv.client_name || '-'} (${inv.contact_name || ''})<br>
          <strong>Status:</strong> ${badge(inv.status)}<br>
          <strong>Issue Date:</strong> ${formatDate(inv.issue_date)} &nbsp;
          <strong>Due Date:</strong> ${formatDate(inv.due_date)}<br>
        </div>
        <table style="font-size:0.8125rem;margin-bottom:1rem">
          <thead><tr><th>Description</th><th>Qty</th><th>Unit Price</th><th>Amount</th></tr></thead>
          <tbody>
            ${(inv.items || []).map(it => `
              <tr>
                <td>${it.description}</td>
                <td>${it.quantity}</td>
                <td>${formatCurrency(it.unit_price)}</td>
                <td>${formatCurrency(it.amount)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <div style="text-align:right;font-size:0.875rem">
          <div>Subtotal: ${formatCurrency(inv.subtotal)}</div>
          ${inv.tax_rate > 0 ? `<div>Tax (${inv.tax_rate}%): ${formatCurrency(inv.tax_amount)}</div>` : ''}
          <div><strong>Total: ${formatCurrency(inv.total)}</strong></div>
          <div>Paid: ${formatCurrency(inv.amount_paid)}</div>
          <div><strong>Balance: ${formatCurrency(inv.total - inv.amount_paid)}</strong></div>
        </div>
      `;
      openModal(`Invoice ${inv.invoice_number}`, body, `<button class="btn btn-secondary" onclick="closeModal()">Close</button>`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async openInvoiceModal() {
    const { data: clients } = await API.getClients();
    const today = new Date().toISOString().split('T')[0];
    const body = `
      <form id="invoice-form">
        <div class="form-row">
          <div class="form-group">
            <label>Client *</label>
            <select class="form-control" name="client_id" required>
              <option value="">Select client...</option>
              ${clients.map(c => `<option value="${c.id}">${c.company_name}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label>Tax Rate (%)</label>
            <input type="number" class="form-control" name="tax_rate" value="0" step="0.01">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Issue Date</label>
            <input type="date" class="form-control" name="issue_date" value="${today}">
          </div>
          <div class="form-group">
            <label>Due Date</label>
            <input type="date" class="form-control" name="due_date">
          </div>
        </div>
        <div class="form-group">
          <label>Notes</label>
          <textarea class="form-control" name="notes"></textarea>
        </div>
        <h4 style="margin:1rem 0 0.5rem">Line Items</h4>
        <div id="invoice-items">
          <div class="invoice-item-row" style="display:grid;grid-template-columns:3fr 1fr 1fr auto;gap:0.5rem;margin-bottom:0.5rem">
            <input type="text" class="form-control" placeholder="Description" data-field="description">
            <input type="number" class="form-control" placeholder="Qty" value="1" data-field="quantity" step="0.01">
            <input type="number" class="form-control" placeholder="Unit price" data-field="unit_price" step="0.01">
            <button type="button" class="btn btn-danger btn-icon btn-sm" onclick="this.parentElement.remove()">x</button>
          </div>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" onclick="Pages.addInvoiceItem()">+ Add Item</button>
      </form>
    `;
    const footer = `
      <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="Pages.saveInvoice()">Create Invoice</button>
    `;
    openModal('New Invoice', body, footer);
  },

  addInvoiceItem() {
    const container = document.getElementById('invoice-items');
    const row = document.createElement('div');
    row.className = 'invoice-item-row';
    row.style.cssText = 'display:grid;grid-template-columns:3fr 1fr 1fr auto;gap:0.5rem;margin-bottom:0.5rem';
    row.innerHTML = `
      <input type="text" class="form-control" placeholder="Description" data-field="description">
      <input type="number" class="form-control" placeholder="Qty" value="1" data-field="quantity" step="0.01">
      <input type="number" class="form-control" placeholder="Unit price" data-field="unit_price" step="0.01">
      <button type="button" class="btn btn-danger btn-icon btn-sm" onclick="this.parentElement.remove()">x</button>
    `;
    container.appendChild(row);
  },

  async saveInvoice() {
    const form = document.getElementById('invoice-form');
    const formData = Object.fromEntries(new FormData(form));
    const rows = document.querySelectorAll('.invoice-item-row');
    const items = [];
    for (const row of rows) {
      const desc = row.querySelector('[data-field="description"]').value;
      const qty = parseFloat(row.querySelector('[data-field="quantity"]').value) || 1;
      const price = parseFloat(row.querySelector('[data-field="unit_price"]').value) || 0;
      if (desc && price > 0) {
        items.push({ description: desc, quantity: qty, unit_price: price });
      }
    }
    if (items.length === 0) { showToast('Add at least one line item', 'error'); return; }

    try {
      await API.createInvoice({
        client_id: formData.client_id,
        issue_date: formData.issue_date,
        due_date: formData.due_date,
        tax_rate: parseFloat(formData.tax_rate) || 0,
        notes: formData.notes,
        items
      });
      showToast('Invoice created');
      closeModal();
      App.navigate('invoices');
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async markInvoicePaid(id, total) {
    try {
      await API.updateInvoice(id, { amount_paid: total, status: 'paid' });
      showToast('Invoice marked as paid');
      App.navigate('invoices');
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async sendInvoice(id) {
    try {
      await API.updateInvoice(id, { status: 'sent' });
      showToast('Invoice marked as sent');
      App.navigate('invoices');
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async deleteInvoice(id) {
    if (!confirm('Delete this invoice?')) return;
    try {
      await API.deleteInvoice(id);
      showToast('Invoice deleted');
      App.navigate('invoices');
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  // ─── REPORTS ──────────────────────────────────
  async reports() {
    try {
      const revenue = await API.getRevenueReport(12);
      const utilization = await API.getUtilizationReport();

      const maxMonthly = Math.max(...(revenue.monthly || []).map(m => m.total_invoiced || 0), 1);

      return `
        <div class="card">
          <div class="card-header"><h3>Monthly Revenue (Last 12 Months)</h3></div>
          <div class="card-body">
            ${(revenue.monthly || []).length === 0 ? '<p style="color:var(--gray-500)">No revenue data yet</p>' : `
              <div class="chart-container" style="height:250px">
                ${revenue.monthly.map(m => `
                  <div class="chart-bar" style="height:${(m.total_invoiced / maxMonthly) * 100}%">
                    <span class="tooltip">${m.month}: ${formatCurrency(m.total_invoiced)}</span>
                  </div>
                `).join('')}
              </div>
              <div class="chart-labels">
                ${revenue.monthly.map(m => `<span>${m.month.slice(5)}</span>`).join('')}
              </div>
            `}
          </div>
        </div>

        <div class="grid-2">
          <div class="card">
            <div class="card-header"><h3>Revenue by Client</h3></div>
            <div class="card-body">
              <table style="font-size:0.8125rem">
                <thead><tr><th>Client</th><th>Revenue</th><th>Invoices</th></tr></thead>
                <tbody>
                  ${(revenue.by_client || []).map(c => `
                    <tr>
                      <td>${c.company_name || 'Unknown'}</td>
                      <td>${formatCurrency(c.total_revenue)}</td>
                      <td>${c.invoice_count}</td>
                    </tr>
                  `).join('')}
                  ${(revenue.by_client || []).length === 0 ? '<tr><td colspan="3" style="color:var(--gray-500)">No data</td></tr>' : ''}
                </tbody>
              </table>
            </div>
          </div>

          <div class="card">
            <div class="card-header"><h3>Team Utilization</h3></div>
            <div class="card-body">
              <table style="font-size:0.8125rem">
                <thead><tr><th>Name</th><th>Total Hrs</th><th>Billable Hrs</th><th>Revenue</th></tr></thead>
                <tbody>
                  ${(utilization.by_user || []).map(u => `
                    <tr>
                      <td>${u.name}</td>
                      <td>${u.total_hours?.toFixed(1)}</td>
                      <td>${u.billable_hours?.toFixed(1)}</td>
                      <td>${formatCurrency(u.revenue)}</td>
                    </tr>
                  `).join('')}
                  ${(utilization.by_user || []).length === 0 ? '<tr><td colspan="4" style="color:var(--gray-500)">No data</td></tr>' : ''}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><h3>Revenue by Service Type</h3></div>
          <div class="card-body">
            <table style="font-size:0.8125rem">
              <thead><tr><th>Service Type</th><th>Revenue</th></tr></thead>
              <tbody>
                ${(revenue.by_service || []).map(s => `
                  <tr>
                    <td>${formatServiceType(s.service_type)}</td>
                    <td>${formatCurrency(s.total_revenue)}</td>
                  </tr>
                `).join('')}
                ${(revenue.by_service || []).length === 0 ? '<tr><td colspan="2" style="color:var(--gray-500)">No data</td></tr>' : ''}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } catch (err) {
      return `<div class="empty-state"><h3>Error loading reports</h3><p>${err.message}</p></div>`;
    }
  },
};
