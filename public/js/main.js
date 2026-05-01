/**
 * WAVE — main.js
 * Funções utilitárias usadas em todas as páginas.
 */

window.WAVE = window.WAVE || {};

WAVE.config = {
  apiBase: '/api',
  discordInvite: 'https://discord.gg/g3Szs6vA',
};

// ---------- TOASTS ----------
WAVE.toast = function (message, type = 'info', duration = 3500) {
  let cont = document.getElementById('toast-container');
  if (!cont) {
    cont = document.createElement('div');
    cont.id = 'toast-container';
    document.body.appendChild(cont);
  }
  const el = document.createElement('div');
  el.className = 'toast' + (type === 'error' ? ' t-err' : type === 'success' ? ' t-ok' : '');
  el.textContent = message;
  cont.appendChild(el);
  setTimeout(() => {
    el.style.transition = 'all 0.3s ease';
    el.style.opacity = '0';
    el.style.transform = 'translateX(40px)';
    setTimeout(() => el.remove(), 300);
  }, duration);
};

// ---------- API HELPER ----------
WAVE.api = async function (path, options = {}) {
  const opts = {
    method: options.method || 'GET',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
  };
  if (options.body) opts.body = typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
  const r = await fetch(WAVE.config.apiBase + path, opts);
  let data = null;
  try { data = await r.json(); } catch {}
  if (!r.ok) {
    const err = new Error((data && data.error) || `HTTP ${r.status}`);
    err.status = r.status;
    err.data = data;
    throw err;
  }
  return data;
};

// ---------- NAV SCROLL STATE ----------
WAVE.initNav = function () {
  const nav = document.getElementById('nav');
  if (!nav) return;
  const onScroll = () => {
    if (window.scrollY > 30) nav.classList.add('scrolled');
    else nav.classList.remove('scrolled');
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Marca link ativo conforme rota
  const path = location.pathname.replace(/\/$/, '') || '/';
  document.querySelectorAll('.nav-links a').forEach(a => {
    const href = a.getAttribute('href').replace(/\/$/, '') || '/';
    if (href === path) a.classList.add('active');
  });

  // Burger mobile
  const burger = document.querySelector('.nav-burger');
  const links = document.querySelector('.nav-links');
  if (burger && links) {
    burger.addEventListener('click', () => {
      const open = links.classList.toggle('open');
      links.style.cssText = open
        ? 'display:flex;flex-direction:column;position:absolute;top:100%;left:0;right:0;background:rgba(2,6,15,0.95);padding:24px;border-top:1px solid var(--border);backdrop-filter:blur(14px);'
        : '';
    });
  }
};

// ---------- REVEAL ON SCROLL ----------
WAVE.initReveal = function () {
  const els = document.querySelectorAll('.reveal');
  if (!els.length) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });
  els.forEach(el => io.observe(el));
};

// ---------- COUNTERS ----------
WAVE.initCounters = function () {
  const els = document.querySelectorAll('.counter');
  if (!els.length) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target;
      const target = parseFloat(el.dataset.target || '0');
      const decimals = parseInt(el.dataset.decimals || '0', 10);
      const duration = 1800;
      const start = performance.now();
      const animate = (now) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        const value = target * eased;
        el.textContent = decimals > 0
          ? value.toFixed(decimals)
          : Math.floor(value).toLocaleString('pt-BR');
        if (t < 1) requestAnimationFrame(animate);
        else el.textContent = decimals > 0 ? target.toFixed(decimals) : target.toLocaleString('pt-BR');
      };
      requestAnimationFrame(animate);
      io.unobserve(el);
    });
  }, { threshold: 0.3 });
  els.forEach(el => io.observe(el));
};

// ---------- SMOOTH ANCHORS ----------
WAVE.initSmoothScroll = function () {
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', (ev) => {
      const id = a.getAttribute('href').slice(1);
      if (!id) return;
      const target = document.getElementById(id);
      if (!target) return;
      ev.preventDefault();
      const top = target.getBoundingClientRect().top + window.scrollY - 70;
      window.scrollTo({ top, behavior: 'smooth' });
    });
  });
};

// ---------- DATE / NUMBER FORMATTERS ----------
WAVE.fmt = {
  date(d) {
    if (!d) return '';
    const dt = new Date(d);
    return dt.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  },
  time(t) {
    if (!t) return '';
    return t.slice(0, 5);
  },
  money(n) {
    return Number(n).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  },
  num(n) {
    return Number(n).toLocaleString('pt-BR');
  },
  weekday(d) {
    const dt = new Date(d);
    const wd = ['DOM','SEG','TER','QUA','QUI','SEX','SÁB'];
    return wd[dt.getDay()];
  },
};

// ---------- BOOT ----------
document.addEventListener('DOMContentLoaded', () => {
  WAVE.initNav();
  WAVE.initReveal();
  WAVE.initCounters();
  WAVE.initSmoothScroll();
});
