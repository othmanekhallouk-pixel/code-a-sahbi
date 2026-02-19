const App = {
  currentPage: 'dashboard',

  navItems: [
    { id: 'dashboard', label: 'Dashboard', icon: 'dashboard', section: 'Main' },
    { id: 'clients', label: 'Clients', icon: 'clients', section: 'Main' },
    { id: 'engagements', label: 'Engagements', icon: 'engagements', section: 'Management' },
    { id: 'time', label: 'Time Tracking', icon: 'time', section: 'Management' },
    { id: 'invoices', label: 'Invoices', icon: 'invoices', section: 'Billing' },
    { id: 'reports', label: 'Reports', icon: 'reports', section: 'Billing' },
  ],

  pageTitles: {
    dashboard: 'Dashboard',
    clients: 'Client Management',
    engagements: 'Engagements',
    time: 'Time Tracking',
    invoices: 'Invoices & Billing',
    reports: 'Reports & Analytics',
  },

  pageHandlers: {
    dashboard: () => Pages.dashboard(),
    clients: () => Pages.clients(),
    engagements: () => Pages.engagements(),
    time: () => Pages.timeTracking(),
    invoices: () => Pages.invoices(),
    reports: () => Pages.reports(),
  },

  init() {
    if (!API.token) {
      this.showLogin();
      return;
    }
    this.showApp();
    this.navigate(this.currentPage);
  },

  showLogin() {
    const app = document.getElementById('app');
    app.innerHTML = Pages.login();
    Pages.loginInit();
  },

  showApp() {
    const user = API.user;
    const initials = ((user.first_name || '')[0] + (user.last_name || '')[0]).toUpperCase();

    const sections = {};
    for (const item of this.navItems) {
      if (!sections[item.section]) sections[item.section] = [];
      sections[item.section].push(item);
    }

    const navHtml = Object.entries(sections).map(([section, items]) => `
      <div class="nav-section">
        <div class="nav-section-title">${section}</div>
        ${items.map(item => `
          <div class="nav-item ${item.id === this.currentPage ? 'active' : ''}" data-page="${item.id}" onclick="App.navigate('${item.id}')">
            ${Icons[item.icon]}
            <span>${item.label}</span>
          </div>
        `).join('')}
      </div>
    `).join('');

    document.getElementById('app').innerHTML = `
      <div class="app-layout">
        <aside class="sidebar">
          <div class="sidebar-header">
            <h1>4A Consulting</h1>
            <div class="tagline">Accounting Management</div>
          </div>
          <nav class="sidebar-nav">${navHtml}</nav>
          <div class="sidebar-footer">
            <div class="user-info">
              <div class="user-avatar">${initials}</div>
              <div class="user-details">
                <div class="name">${user.first_name} ${user.last_name}</div>
                <div class="role">${user.role}</div>
              </div>
            </div>
            <div style="margin-top:0.75rem">
              <button class="btn btn-secondary btn-sm" onclick="App.logout()" style="width:100%;justify-content:center;gap:0.5rem">
                ${Icons.logout} Sign Out
              </button>
            </div>
          </div>
        </aside>
        <main class="main-content">
          <div class="top-bar">
            <h2 id="page-title">${this.pageTitles[this.currentPage]}</h2>
          </div>
          <div class="page-content" id="page-content">
            <div style="text-align:center;padding:3rem;color:var(--gray-500)">Loading...</div>
          </div>
        </main>
      </div>
    `;
  },

  async navigate(page) {
    if (page === 'login') {
      this.showLogin();
      return;
    }

    if (!API.token) {
      this.showLogin();
      return;
    }

    this.currentPage = page;

    const pageContent = document.getElementById('page-content');
    const pageTitle = document.getElementById('page-title');

    if (!pageContent) {
      this.showApp();
      return;
    }

    pageTitle.textContent = this.pageTitles[page] || page;
    pageContent.innerHTML = '<div style="text-align:center;padding:3rem;color:var(--gray-500)">Loading...</div>';

    // Update active nav
    document.querySelectorAll('.nav-item').forEach(el => {
      el.classList.toggle('active', el.dataset.page === page);
    });

    try {
      const handler = this.pageHandlers[page];
      if (handler) {
        const html = await handler();
        pageContent.innerHTML = html;

        // Call page-specific init if exists
        const initFn = Pages[page + 'Init'];
        if (initFn) initFn();
      }
    } catch (err) {
      pageContent.innerHTML = `<div class="empty-state"><h3>Error</h3><p>${err.message}</p></div>`;
    }
  },

  logout() {
    API.clearAuth();
    this.showLogin();
  },
};

// Start the app
document.addEventListener('DOMContentLoaded', () => App.init());
