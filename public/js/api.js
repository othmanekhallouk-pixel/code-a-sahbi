const API = {
  token: localStorage.getItem('token'),
  user: JSON.parse(localStorage.getItem('user') || 'null'),

  setAuth(token, user) {
    this.token = token;
    this.user = user;
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
  },

  clearAuth() {
    this.token = null;
    this.user = null;
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },

  async request(method, path, body) {
    const opts = {
      method,
      headers: { 'Content-Type': 'application/json' },
    };
    if (this.token) opts.headers['Authorization'] = `Bearer ${this.token}`;
    if (body) opts.body = JSON.stringify(body);

    const res = await fetch(`/api${path}`, opts);
    const data = await res.json();
    if (!res.ok) {
      if (res.status === 401) {
        this.clearAuth();
        App.navigate('login');
      }
      throw new Error(data.error || 'Request failed');
    }
    return data;
  },

  get(path) { return this.request('GET', path); },
  post(path, body) { return this.request('POST', path, body); },
  put(path, body) { return this.request('PUT', path, body); },
  del(path) { return this.request('DELETE', path); },

  // Auth
  login(email, password) { return this.post('/auth/login', { email, password }); },
  register(data) { return this.post('/auth/register', data); },

  // Clients
  getClients(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return this.get(`/clients${qs ? '?' + qs : ''}`);
  },
  getClient(id) { return this.get(`/clients/${id}`); },
  createClient(data) { return this.post('/clients', data); },
  updateClient(id, data) { return this.put(`/clients/${id}`, data); },
  deleteClient(id) { return this.del(`/clients/${id}`); },

  // Engagements
  getEngagements(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return this.get(`/engagements${qs ? '?' + qs : ''}`);
  },
  getEngagement(id) { return this.get(`/engagements/${id}`); },
  createEngagement(data) { return this.post('/engagements', data); },
  updateEngagement(id, data) { return this.put(`/engagements/${id}`, data); },
  deleteEngagement(id) { return this.del(`/engagements/${id}`); },

  // Time Entries
  getTimeEntries(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return this.get(`/time-entries${qs ? '?' + qs : ''}`);
  },
  createTimeEntry(data) { return this.post('/time-entries', data); },
  updateTimeEntry(id, data) { return this.put(`/time-entries/${id}`, data); },
  deleteTimeEntry(id) { return this.del(`/time-entries/${id}`); },

  // Invoices
  getInvoices(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return this.get(`/invoices${qs ? '?' + qs : ''}`);
  },
  getInvoice(id) { return this.get(`/invoices/${id}`); },
  createInvoice(data) { return this.post('/invoices', data); },
  updateInvoice(id, data) { return this.put(`/invoices/${id}`, data); },
  deleteInvoice(id) { return this.del(`/invoices/${id}`); },
  generateInvoiceFromTime(engagementId) { return this.post(`/invoices/generate/generate-from-time`, { engagement_id: engagementId }); },

  // Reports
  getDashboard() { return this.get('/reports/dashboard'); },
  getRevenueReport(period) { return this.get(`/reports/revenue?period=${period || 12}`); },
  getUtilizationReport(start, end) {
    const params = {};
    if (start) params.start_date = start;
    if (end) params.end_date = end;
    const qs = new URLSearchParams(params).toString();
    return this.get(`/reports/utilization${qs ? '?' + qs : ''}`);
  },
};
