/**
 * WAVE — auth.js (cliente)
 * Gerencia estado de login no front, renderiza area do usuário no nav.
 */
WAVE.auth = {
  user: null,

  async fetchMe() {
    try {
      const data = await WAVE.api('/auth/me');
      this.user = data.user;
    } catch {
      this.user = null;
    }
    this.renderNav();
    return this.user;
  },

  async login(username, password) {
    const data = await WAVE.api('/auth/login', { method: 'POST', body: { username, password } });
    this.user = data.user;
    this.renderNav();
    return data;
  },

  async register(payload) {
    const data = await WAVE.api('/auth/register', { method: 'POST', body: payload });
    this.user = data.user;
    this.renderNav();
    return data;
  },

  async logout() {
    try { await WAVE.api('/auth/logout', { method: 'POST' }); } catch {}
    this.user = null;
    this.renderNav();
    location.href = '/';
  },

  isAdmin() {
    return !!(this.user && this.user.isAdmin);
  },

  renderNav() {
    const slot = document.getElementById('nav-user-slot');
    if (!slot) return;
    if (!this.user) {
      slot.innerHTML = `
        <a href="/login" class="nav-cta">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/>
            <polyline points="10 17 15 12 10 7"/>
            <line x1="15" y1="12" x2="3" y2="12"/>
          </svg>
          <span>Entrar</span>
        </a>`;
      return;
    }
    const initial = (this.user.display_name || this.user.username || '?').charAt(0).toUpperCase();
    const adminBadge = this.user.isAdmin ? '<span class="badge-admin">ADMIN</span>' : '';
    slot.innerHTML = `
      <div class="nav-user" id="nav-user-btn">
        <span class="av">${initial}</span>
        <span class="nm">${this.user.display_name || this.user.username}</span>
        ${adminBadge}
      </div>
      <div id="nav-user-menu" class="user-menu hidden"></div>`;

    // Menu dropdown
    const btn = document.getElementById('nav-user-btn');
    const menu = document.getElementById('nav-user-menu');
    const adminLink = this.user.isAdmin ? `<a href="/admin"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2 4 6v6c0 5 3.5 9.5 8 10 4.5-.5 8-5 8-10V6l-8-4z"/></svg> Painel Admin</a>` : '';
    menu.innerHTML = `
      <div class="user-menu-head">
        <strong>${this.user.display_name || this.user.username}</strong>
        <span class="muted">ID #${this.user.id}</span>
      </div>
      ${adminLink}
      <a href="#" id="logout-link"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg> Sair</a>`;

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      menu.classList.toggle('hidden');
    });
    document.addEventListener('click', () => menu.classList.add('hidden'));
    document.getElementById('logout-link').addEventListener('click', (e) => {
      e.preventDefault();
      this.logout();
    });
  },

  /** Redireciona pra login se não tiver user */
  requireLogin() {
    if (!this.user) {
      location.href = '/login?next=' + encodeURIComponent(location.pathname);
      return false;
    }
    return true;
  },

  /** Redireciona se não for admin */
  requireAdmin() {
    if (!this.user) {
      location.href = '/login?next=' + encodeURIComponent(location.pathname);
      return false;
    }
    if (!this.user.isAdmin) {
      WAVE.toast('Apenas administradores acessam essa área.', 'error');
      setTimeout(() => location.href = '/', 1200);
      return false;
    }
    return true;
  },
};

// CSS dinâmico do menu
(function injectMenuCSS() {
  const css = `
    .user-menu {
      position: absolute;
      top: calc(100% + 10px);
      right: 28px;
      min-width: 220px;
      background: rgba(2, 6, 15, 0.95);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      border: 1px solid var(--border);
      border-radius: 8px;
      box-shadow: 0 20px 60px -15px rgba(0,0,0,0.6), 0 0 24px rgba(0,229,255,0.18);
      padding: 8px;
      z-index: 200;
      animation: menuIn 0.2s ease;
    }
    @keyframes menuIn { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: translateY(0); } }
    .user-menu-head {
      padding: 12px 14px;
      border-bottom: 1px solid var(--border);
      margin-bottom: 6px;
    }
    .user-menu-head strong { display: block; color: var(--white); font-size: 14px; }
    .user-menu-head span { font-size: 12px; }
    .user-menu a {
      display: flex; align-items: center; gap: 10px;
      padding: 10px 14px;
      color: var(--text);
      font-size: 14px;
      border-radius: 4px;
      transition: all 0.2s ease;
    }
    .user-menu a:hover { background: rgba(0,229,255,0.08); color: var(--neon-cyan); }
    .user-menu a svg { width: 16px; height: 16px; }
  `;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);
})();

// Auto-load
document.addEventListener('DOMContentLoaded', () => WAVE.auth.fetchMe());
