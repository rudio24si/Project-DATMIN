/* =================================================
   MAIN.JS — XAI Deep Audio Research | Kelompok 14
   ================================================= */

'use strict';

// ─── DOM Ready ───────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initNavbar();
  initWaveCanvas();
  initCounters();
  initScrollReveal();
  initRingAnimations();
});

// ─── 1. Navbar ────────────────────────────────────
function initNavbar() {
  const header = document.getElementById('site-header');
  const burger = document.getElementById('burger');
  const nav    = document.getElementById('main-nav');

  // Scroll effect
  window.addEventListener('scroll', () => {
    if (window.scrollY > 30) {
      header?.classList.add('scrolled');
    } else {
      header?.classList.remove('scrolled');
    }
  }, { passive: true });

  // Mobile burger
  burger?.addEventListener('click', () => {
    nav?.classList.toggle('open');
    // Animate burger lines
    const spans = burger.querySelectorAll('span');
    burger.classList.toggle('active');
    if (burger.classList.contains('active')) {
      spans[0].style.transform = 'rotate(45deg) translate(5px, 5px)';
      spans[1].style.opacity = '0';
      spans[2].style.transform = 'rotate(-45deg) translate(5px, -5px)';
    } else {
      spans.forEach(s => { s.style.transform = ''; s.style.opacity = ''; });
    }
  });

  // Close nav on link click
  nav?.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      nav.classList.remove('open');
      burger?.classList.remove('active');
      burger?.querySelectorAll('span').forEach(s => {
        s.style.transform = '';
        s.style.opacity = '';
      });
    });
  });
}

// ─── 2. Audio Waveform Canvas ─────────────────────
function initWaveCanvas() {
  const canvas = document.getElementById('wave-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let W, H, animId;

  const WAVES = [
    { amp: 0.04, freq: 0.8,  speed: 0.008, phase: 0,    color: 'rgba(59,130,246,0.35)',  width: 1.5 },
    { amp: 0.025, freq: 1.3, speed: 0.012, phase: 1.2,  color: 'rgba(6,182,212,0.25)',   width: 1.2 },
    { amp: 0.06, freq: 0.5,  speed: 0.005, phase: 2.5,  color: 'rgba(139,92,246,0.18)',  width: 1.0 },
    { amp: 0.015,freq: 2.1,  speed: 0.018, phase: 0.7,  color: 'rgba(59,130,246,0.15)',  width: 0.8 },
    { amp: 0.03, freq: 1.0,  speed: 0.009, phase: 3.8,  color: 'rgba(99,102,241,0.2)',   width: 1.0 },
  ];

  // Dots (nodes) representing audio samples
  const DOTS = Array.from({ length: 60 }, () => ({
    x: Math.random(),
    y: Math.random() * 0.85 + 0.05,
    r: Math.random() * 1.5 + 0.5,
    a: Math.random() * Math.PI * 2,
    speed: (Math.random() - 0.5) * 0.002,
    baseAlpha: Math.random() * 0.3 + 0.05,
  }));

  let t = 0;

  function resize() {
    W = canvas.width  = canvas.offsetWidth;
    H = canvas.height = canvas.offsetHeight;
  }

  function drawWave(wave) {
    const midY = H * 0.5;
    ctx.beginPath();
    ctx.lineWidth = wave.width;
    ctx.strokeStyle = wave.color;

    for (let x = 0; x <= W; x += 2) {
      const progress = x / W;
      const envelope = Math.sin(progress * Math.PI) * 0.9 + 0.1;
      const y = midY + Math.sin(progress * wave.freq * Math.PI * 2 + wave.phase + t * wave.speed * 200) * H * wave.amp * envelope;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  function drawDots() {
    DOTS.forEach(dot => {
      dot.a += dot.speed;
      const x = dot.x * W + Math.sin(dot.a) * 8;
      const y = dot.y * H + Math.cos(dot.a * 0.7) * 5;
      const alpha = dot.baseAlpha * (0.8 + 0.2 * Math.sin(dot.a * 3));
      ctx.beginPath();
      ctx.arc(x, y, dot.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(59,130,246,${alpha})`;
      ctx.fill();
    });
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    WAVES.forEach(drawWave);
    drawDots();
    t++;
    animId = requestAnimationFrame(draw);
  }

  resize();
  window.addEventListener('resize', resize, { passive: true });
  draw();
}

// ─── 3. Animated Counters ─────────────────────────
function initCounters() {
  const els = document.querySelectorAll('.metric-val[data-target]');
  if (!els.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const target = parseFloat(el.dataset.target);
      const suffix = el.dataset.suffix || '';
      const isFloat = String(target).includes('.');
      const duration = 1800;
      const start = performance.now();

      function tick(now) {
        const elapsed = now - start;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
        const val = target * eased;
        el.textContent = (isFloat ? val.toFixed(1) : Math.floor(val).toLocaleString('id-ID')) + suffix;
        if (progress < 1) requestAnimationFrame(tick);
        else el.textContent = (isFloat ? target.toFixed(1) : target.toLocaleString('id-ID')) + suffix;
      }

      requestAnimationFrame(tick);
      observer.unobserve(el);
    });
  }, { threshold: 0.5 });

  els.forEach(el => observer.observe(el));
}

// ─── 4. Scroll Reveal ─────────────────────────────
function initScrollReveal() {
  const targets = [
    '.pillar-card',
    '.pipeline-step',
    '.contrib-item',
    '.metric-card',
    '.team-card',
    '.about-grid',
    '.supervisor-box',
    '.card',
  ].join(', ');

  const els = document.querySelectorAll(targets);
  els.forEach(el => el.classList.add('reveal'));

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry, i) => {
      if (!entry.isIntersecting) return;
      // Stagger siblings
      const siblings = [...entry.target.parentElement.children];
      const idx = siblings.indexOf(entry.target);
      setTimeout(() => {
        entry.target.classList.add('visible');
      }, idx * 70);
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  els.forEach(el => observer.observe(el));
}

// ─── 5. Ring Chart Animations ─────────────────────
function initRingAnimations() {
  const rings = document.querySelectorAll('.ring-fill');
  if (!rings.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('animate');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.3 });

  rings.forEach(ring => observer.observe(ring));
}
