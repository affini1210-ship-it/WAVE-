/**
 * WAVE — layout.js
 * Injeta a navbar e o footer em todas as páginas internas
 * pra evitar repetir código.
 */
(function () {
  const NAV_HTML = `
    <nav class="nav" id="nav">
      <div class="nav-inner">
        <a href="/" class="brand">
          <span class="brand-mark">
            <svg viewBox="0 0 40 40" fill="none">
              <path d="M2 22 Q 8 8, 14 22 T 26 22 T 38 22" stroke="#00e5ff" stroke-width="2.5" fill="none" stroke-linecap="round"/>
              <path d="M2 28 Q 8 16, 14 28 T 26 28 T 38 28" stroke="#0042ff" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.7"/>
            </svg>
          </span>
          <span class="brand-name">WAVE</span>
        </a>
        <ul class="nav-links">
          <li><a href="/" data-route="/"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>Início</a></li>
          <li><a href="/loja" data-route="/loja"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>Loja</a></li>
          <li><a href="/cronograma" data-route="/cronograma"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>Cronograma</a></li>
          <li><a href="/atualizacoes" data-route="/atualizacoes"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v4"/><path d="m16.24 7.76 2.83-2.83"/><path d="M18 12h4"/><path d="m16.24 16.24 2.83 2.83"/><path d="M12 18v4"/><path d="m4.93 19.07 2.83-2.83"/><path d="M2 12h4"/><path d="m4.93 4.93 2.83 2.83"/></svg>Atualizações</a></li>
          <li><a href="/leaderboard" data-route="/leaderboard"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="13 17 18 12 13 7"/><polyline points="6 17 11 12 6 7"/></svg>Leaderboard</a></li>
          <li><a href="/ranking" data-route="/ranking"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>Ranking</a></li>
        </ul>
        <div id="nav-user-slot"></div>
        <button class="nav-burger" aria-label="Menu"><span></span></button>
      </div>
    </nav>
  `;

  const FOOTER_HTML = `
    <footer class="footer">
      <div class="footer-grid">
        <div class="footer-brand">
          <a href="/" class="brand">
            <span class="brand-mark">
              <svg viewBox="0 0 40 40" fill="none">
                <path d="M2 22 Q 8 8, 14 22 T 26 22 T 38 22" stroke="#00e5ff" stroke-width="2.5" fill="none" stroke-linecap="round"/>
              </svg>
            </span>
            <span class="brand-name">WAVE</span>
          </a>
          <p>O melhor servidor PvP do Brasil. Construído por jogadores, para jogadores. Combate justo, eventos com premiação real e uma comunidade que vive o jogo.</p>
          <div class="footer-socials">
            <a href="https://discord.gg/g3Szs6vA" target="_blank" rel="noopener" class="soc" aria-label="Discord"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.099.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/></svg></a>
            <a href="#" class="soc" aria-label="YouTube"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg></a>
            <a href="#" class="soc" aria-label="Twitch"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z"/></svg></a>
            <a href="#" class="soc" aria-label="Instagram"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="2" width="20" height="20" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg></a>
          </div>
        </div>
        <div class="footer-col">
          <h5>Navegar</h5>
          <ul>
            <li><a href="/">Início</a></li>
            <li><a href="/loja">Loja</a></li>
            <li><a href="/cronograma">Cronograma</a></li>
            <li><a href="/atualizacoes">Atualizações</a></li>
            <li><a href="/leaderboard">Leaderboard</a></li>
            <li><a href="/ranking">Ranking</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h5>Comunidade</h5>
          <ul>
            <li><a href="https://discord.gg/g3Szs6vA" target="_blank">Discord</a></li>
            <li><a href="#">Regras</a></li>
            <li><a href="#">Suporte</a></li>
            <li><a href="#">Reportar</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h5>Conta</h5>
          <ul>
            <li><a href="/login">Entrar</a></li>
            <li><a href="/register">Cadastrar</a></li>
            <li><a href="#">Termos</a></li>
            <li><a href="#">Privacidade</a></li>
          </ul>
        </div>
      </div>
      <div class="footer-mark">WAVE</div>
      <div class="footer-bottom">
        <p>© 2026 WAVE. Todos os direitos reservados.</p>
        <div class="legal">
          <a href="#">Termos de Uso</a>
          <a href="#">Privacidade</a>
          <a href="#">Cookies</a>
        </div>
      </div>
    </footer>
  `;

  // Injeta nav e footer onde houver placeholders
  document.addEventListener('DOMContentLoaded', () => {
    const navSlot = document.getElementById('nav-slot');
    if (navSlot) navSlot.outerHTML = NAV_HTML;
    const footSlot = document.getElementById('footer-slot');
    if (footSlot) footSlot.outerHTML = FOOTER_HTML;

    // Marca link ativo
    const path = location.pathname.replace(/\/$/, '') || '/';
    document.querySelectorAll('.nav-links a[data-route]').forEach(a => {
      if (a.dataset.route === path) a.classList.add('active');
    });
  });
})();
