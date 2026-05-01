/**
 * WAVE — effects.js
 *
 * Hero canvas:
 *  1) Camadas de ondas neon
 *  2) Partículas conectadas (rede neural) que respondem ao mouse criando
 *     a "teia" pentagonal/triangular onde o cursor passa.
 */
(function () {
  // ============== ONDAS DE FUNDO ==============
  const heroCanvas = document.getElementById('hero-canvas');
  if (heroCanvas) initWaves(heroCanvas);

  // ============== TEIA DE PARTÍCULAS ==============
  const particleCanvas = document.getElementById('particle-canvas');
  if (particleCanvas) initParticleNetwork(particleCanvas);


  function initWaves(canvas) {
    const ctx = canvas.getContext('2d');
    let DPR = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0, h = 0;
    let t = 0;

    function resize() {
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth = window.innerWidth;
      h = canvas.clientHeight = canvas.parentElement.clientHeight;
      canvas.width = w * DPR;
      canvas.height = h * DPR;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }

    function frame() {
      t += 16;
      ctx.fillStyle = 'rgba(2, 6, 15, 0.18)';
      ctx.fillRect(0, 0, w, h);

      // raios verticais sutis
      const beams = 4;
      for (let i = 0; i < beams; i++) {
        const x = (w / (beams + 1)) * (i + 1) + Math.sin(t * 0.0006 + i) * 30;
        const grad = ctx.createLinearGradient(x, 0, x, h);
        grad.addColorStop(0, 'rgba(0, 229, 255, 0)');
        grad.addColorStop(0.4, 'rgba(0, 229, 255, 0.05)');
        grad.addColorStop(0.7, 'rgba(33, 150, 255, 0.04)');
        grad.addColorStop(1, 'rgba(0, 229, 255, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(x - 1, 0, 2, h);
      }

      // ondas
      const layers = [
        { amp: 38, freq: 0.0028, speed: 0.0007, y: h * 0.62, color: 'rgba(0, 80, 180, 0.32)', width: 2 },
        { amp: 50, freq: 0.0021, speed: 0.0009, y: h * 0.72, color: 'rgba(0, 140, 255, 0.38)', width: 2 },
        { amp: 64, freq: 0.0016, speed: 0.0011, y: h * 0.84, color: 'rgba(0, 229, 255, 0.55)', width: 2.4 },
        { amp: 80, freq: 0.0012, speed: 0.0014, y: h * 0.95, color: 'rgba(0, 229, 255, 0.95)', width: 3 }
      ];
      layers.forEach((L, idx) => {
        ctx.beginPath();
        for (let x = 0; x <= w; x += 4) {
          const yy =
            L.y +
            Math.sin(x * L.freq + t * L.speed) * L.amp +
            Math.sin(x * L.freq * 2 + t * L.speed * 1.3) * (L.amp * 0.35) +
            Math.cos(x * L.freq * 0.6 + t * L.speed * 0.7) * (L.amp * 0.25);
          if (x === 0) ctx.moveTo(x, yy);
          else ctx.lineTo(x, yy);
        }
        ctx.strokeStyle = L.color;
        ctx.lineWidth = L.width + 4;
        ctx.shadowColor = 'rgba(0, 229, 255, 0.6)';
        ctx.shadowBlur = idx >= 2 ? 22 : 8;
        ctx.globalAlpha = 0.6;
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1;
        ctx.lineWidth = L.width;
        ctx.stroke();
      });

      requestAnimationFrame(frame);
    }

    window.addEventListener('resize', resize);
    resize();
    frame();
  }

  // ============================================================
  // PARTICLE NETWORK (TEIA INTERATIVA SEGUINDO O MOUSE)
  // ============================================================
  function initParticleNetwork(canvas) {
    const ctx = canvas.getContext('2d');
    let DPR = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0, h = 0;
    let particles = [];
    const mouse = { x: -9999, y: -9999, active: false, lastMove: 0 };

    // Configurações
    const CONFIG = {
      density: 16000,         // menor = mais partículas
      maxParticles: 110,
      minParticles: 60,
      connectDist: 130,       // distância máx de conexão entre partículas
      mouseConnectDist: 220,  // alcance da influência do mouse
      mouseRepel: 80,         // raio onde mouse afasta as partículas
      particleSpeed: 0.25,
    };

    function resize() {
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth = window.innerWidth;
      h = canvas.clientHeight = canvas.parentElement.clientHeight;
      canvas.width = w * DPR;
      canvas.height = h * DPR;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      initParticles();
    }

    function initParticles() {
      const target = Math.max(
        CONFIG.minParticles,
        Math.min(CONFIG.maxParticles, Math.floor((w * h) / CONFIG.density))
      );
      particles = new Array(target).fill(0).map(() => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * CONFIG.particleSpeed,
        vy: (Math.random() - 0.5) * CONFIG.particleSpeed,
        r: 1 + Math.random() * 1.4,
        baseAlpha: 0.4 + Math.random() * 0.5,
      }));
    }

    function update() {
      for (const p of particles) {
        // Movimento autônomo
        p.x += p.vx;
        p.y += p.vy;

        // Bounce nas bordas
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
        p.x = Math.max(0, Math.min(w, p.x));
        p.y = Math.max(0, Math.min(h, p.y));

        // Repulsão suave do mouse (cria efeito de "afastar")
        if (mouse.active) {
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const d2 = dx * dx + dy * dy;
          const r2 = CONFIG.mouseRepel * CONFIG.mouseRepel;
          if (d2 < r2 && d2 > 0.1) {
            const d = Math.sqrt(d2);
            const f = (1 - d / CONFIG.mouseRepel) * 1.2;
            p.x += (dx / d) * f;
            p.y += (dy / d) * f;
          }
        }
      }
    }

    function drawConnections() {
      // Conexões entre partículas próximas
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < CONFIG.connectDist) {
            const op = Math.pow(1 - d / CONFIG.connectDist, 1.4) * 0.55;
            ctx.strokeStyle = `rgba(0, 229, 255, ${op})`;
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
    }

    function drawMouseLines() {
      // Linhas das partículas até o cursor — esse é o EFEITO PRINCIPAL
      // que cria a "teia" pentagonal/triangular onde o mouse passa.
      if (!mouse.active) return;
      const r = CONFIG.mouseConnectDist;
      const r2 = r * r;

      // Coleta partículas próximas
      const near = [];
      for (const p of particles) {
        const dx = p.x - mouse.x;
        const dy = p.y - mouse.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < r2) {
          near.push({ p, d: Math.sqrt(d2) });
        }
      }

      // 1) Linhas do mouse para cada partícula próxima
      for (const { p, d } of near) {
        const op = Math.pow(1 - d / r, 1.6) * 0.95;
        // brilho externo
        ctx.strokeStyle = `rgba(0, 229, 255, ${op * 0.55})`;
        ctx.lineWidth = 2.6;
        ctx.shadowColor = '#00e5ff';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(mouse.x, mouse.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        // núcleo nítido
        ctx.shadowBlur = 0;
        ctx.strokeStyle = `rgba(124, 240, 255, ${op})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // 2) Conexões entre as partículas próximas (formando os polígonos)
      for (let i = 0; i < near.length; i++) {
        for (let j = i + 1; j < near.length; j++) {
          const a = near[i].p, b = near[j].p;
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < CONFIG.connectDist * 1.6) {
            const proximityFactor = (1 - near[i].d / r) * (1 - near[j].d / r);
            const op = Math.pow(1 - dist / (CONFIG.connectDist * 1.6), 1.4) * proximityFactor * 0.9;
            ctx.strokeStyle = `rgba(0, 229, 255, ${op})`;
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // 3) Glow no cursor
      const grad = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 60);
      grad.addColorStop(0, 'rgba(0, 229, 255, 0.4)');
      grad.addColorStop(0.5, 'rgba(0, 229, 255, 0.1)');
      grad.addColorStop(1, 'rgba(0, 229, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(mouse.x, mouse.y, 60, 0, Math.PI * 2);
      ctx.fill();
    }

    function drawParticles() {
      for (const p of particles) {
        // Realça partículas perto do mouse
        let alpha = p.baseAlpha;
        let radius = p.r;
        if (mouse.active) {
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < CONFIG.mouseConnectDist) {
            const factor = 1 - d / CONFIG.mouseConnectDist;
            alpha = Math.min(1, alpha + factor * 0.6);
            radius = p.r + factor * 1.4;
          }
        }
        ctx.fillStyle = `rgba(124, 240, 255, ${alpha})`;
        ctx.shadowColor = '#00e5ff';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
    }

    function frame() {
      // Limpa
      ctx.clearRect(0, 0, w, h);
      update();
      drawConnections();
      drawMouseLines();
      drawParticles();
      requestAnimationFrame(frame);
    }

    function trackMouse(e) {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x < 0 || x > w || y < 0 || y > h) {
        mouse.active = false;
        return;
      }
      mouse.x = x;
      mouse.y = y;
      mouse.active = true;
      mouse.lastMove = Date.now();
    }

    function trackTouch(e) {
      if (e.touches && e.touches.length) {
        const t = e.touches[0];
        const rect = canvas.getBoundingClientRect();
        mouse.x = t.clientX - rect.left;
        mouse.y = t.clientY - rect.top;
        mouse.active = true;
      }
    }

    // Mouse fica ativo no body inteiro (já que canvas pega o hero todo)
    window.addEventListener('mousemove', trackMouse, { passive: true });
    window.addEventListener('mouseout', () => mouse.active = false);
    window.addEventListener('touchmove', trackTouch, { passive: true });
    window.addEventListener('touchend', () => mouse.active = false);
    window.addEventListener('resize', resize);

    resize();
    frame();
  }
})();
