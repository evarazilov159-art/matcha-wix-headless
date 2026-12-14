// Motion layer: reveals, hero parallax + rising bubbles, card tilt, fly-to-cart,
// whisk cursor with a fine matcha-powder trail. Off for prefers-reduced-motion.

export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(pointer: fine)').matches;

// ---------- Scroll reveal, split headings, tilt ----------
let io;
export function enhance(root = document) {
  if (!io) {
    io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  }
  root.querySelectorAll('[data-reveal]:not(.in)').forEach((el, i) => {
    el.style.setProperty('--i', el.dataset.reveal || i % 6);
    if (reduced) el.classList.add('in'); else io.observe(el);
  });
  root.querySelectorAll('[data-split]:not(.split)').forEach((h) => {
    h.classList.add('split');
    let k = 0;
    const wrap = (node) => {
      if (node.nodeType === 3) {
        const frag = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach((w) => {
          if (!w.trim()) { frag.appendChild(document.createTextNode(w)); return; }
          const o = document.createElement('span'); o.className = 'w';
          const i = document.createElement('span'); i.style.setProperty('--i', k++); i.textContent = w;
          o.appendChild(i); frag.appendChild(o);
        });
        node.replaceWith(frag);
      } else [...node.childNodes].forEach(wrap);
    };
    [...h.childNodes].forEach(wrap);
  });
  if (!reduced && finePointer) root.querySelectorAll('.card').forEach(tilt);
}

function tilt(card) {
  if (card.dataset.tilt) return;
  card.dataset.tilt = '1';
  const img = card.querySelector('.card-img');
  card.addEventListener('pointermove', (e) => {
    const r = img.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    img.style.setProperty('--rx', `${(-y * 6).toFixed(2)}deg`);
    img.style.setProperty('--ry', `${(x * 6).toFixed(2)}deg`);
  });
  card.addEventListener('pointerleave', () => { img.style.setProperty('--rx', '0deg'); img.style.setProperty('--ry', '0deg'); });
}

// ---------- Hero: parallax background + slow rising bubbles ----------
export function hero(section) {
  if (!section) return () => {};
  const bg = section.querySelector('.hero-bg');
  const onMove = (e) => {
    const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
    bg.style.setProperty('--px', `${(-x * 24).toFixed(1)}px`);
    bg.style.setProperty('--py', `${(-y * 16).toFixed(1)}px`);
  };
  const onScroll = () => bg.style.setProperty('--sy', `${Math.min(scrollY, innerHeight) * 0.25}px`);
  if (!reduced) { if (finePointer) addEventListener('pointermove', onMove, { passive: true }); addEventListener('scroll', onScroll, { passive: true }); }
  const stop = bubbles(section.querySelector('canvas'));
  return () => { removeEventListener('pointermove', onMove); removeEventListener('scroll', onScroll); stop(); };
}

export function bubbles(c) {
  if (!c || reduced) return () => {};
  const ctx = c.getContext('2d');
  let w, h, raf, alive = true;
  const size = () => { w = c.width = c.offsetWidth * devicePixelRatio; h = c.height = c.offsetHeight * devicePixelRatio; };
  size(); addEventListener('resize', size);
  const B = Array.from({ length: 46 }, () => spawn(true));
  function spawn(any) {
    return { x: Math.random(), y: any ? Math.random() : 1.05, r: (1 + Math.random() * 4) * devicePixelRatio, v: 0.0004 + Math.random() * 0.0012, s: Math.random() * 6.28, a: 0.25 + Math.random() * 0.45 };
  }
  (function frame() {
    if (!alive) return;
    ctx.clearRect(0, 0, w, h);
    for (const b of B) {
      b.y -= b.v; b.s += 0.02;
      if (b.y < -0.05) Object.assign(b, spawn(false));
      const x = b.x * w + Math.sin(b.s) * 6, y = b.y * h;
      ctx.globalAlpha = b.a;
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1 * devicePixelRatio;
      ctx.beginPath(); ctx.arc(x, y, b.r, 0, 6.283); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(x - b.r * 0.35, y - b.r * 0.35, b.r * 0.28, 0, 6.283); ctx.fill();
    }
    raf = requestAnimationFrame(frame);
  })();
  return () => { alive = false; cancelAnimationFrame(raf); removeEventListener('resize', size); };
}

// ---------- Background images that drift on scroll ----------
export function drift(root = document) {
  if (reduced) return;
  const els = [...root.querySelectorAll('[data-drift]')];
  const f = () => els.forEach((el) => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--d', `${((r.top + r.height / 2 - innerHeight / 2) * -0.12).toFixed(1)}px`);
  });
  f(); addEventListener('scroll', f, { passive: true });
}

// ---------- Fly to cart ----------
export function flyToCart(img) {
  const target = document.getElementById('cartBtn');
  const badge = document.getElementById('cartCount');
  if (!img || !target) return;
  if (!reduced) {
    const a = img.getBoundingClientRect(), b = target.getBoundingClientRect();
    const ghost = img.cloneNode();
    Object.assign(ghost.style, { position: 'fixed', left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px`, borderRadius: '4px', zIndex: 80, pointerEvents: 'none', objectFit: 'cover' });
    document.body.appendChild(ghost);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    ghost.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: `translate(${dx * 0.55}px, ${dy * 0.25 - 60}px) scale(.4)`, opacity: 0.95, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(.06)`, opacity: 0.3 },
    ], { duration: 900, easing: 'cubic-bezier(.6,0,.25,1)' }).onfinish = () => ghost.remove();
  }
  setTimeout(() => { badge.classList.remove('pop'); void badge.offsetWidth; badge.classList.add('pop'); }, reduced ? 0 : 850);
}

// ---------- Whisk cursor + fine matcha powder ----------
export function cursor() {
  if (!finePointer) return;
  document.documentElement.classList.add('whisk-cursor');
  if (reduced) return;
  const c = document.createElement('canvas');
  c.className = 'powder'; c.setAttribute('aria-hidden', 'true');
  document.body.appendChild(c);
  const ctx = c.getContext('2d');
  const dots = [];
  const size = () => { c.width = innerWidth * devicePixelRatio; c.height = innerHeight * devicePixelRatio; ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0); };
  size(); addEventListener('resize', size);
  let last = 0, running = false;
  const kick = () => { if (!running) { running = true; requestAnimationFrame(frame); } };
  addEventListener('pointermove', (e) => {
    const now = performance.now(); if (now - last < 40) return; last = now;
    dots.push({ x: e.clientX + 6 + Math.random() * 4, y: e.clientY + 26 + Math.random() * 4, vx: (Math.random() - 0.5) * 0.3, vy: 0.3 + Math.random() * 0.5, r: 0.8 + Math.random() * 1.4, a: 0.55, c: '#6d8b3a' });
    kick();
  }, { passive: true });
  addEventListener('pointerdown', (e) => {
    for (let i = 0; i < 14; i++) { const t = (i / 14) * 6.283; dots.push({ x: e.clientX, y: e.clientY + 22, vx: Math.cos(t) * 1.8, vy: Math.sin(t) * 1.8 - 0.6, r: 1 + Math.random() * 1.8, a: 0.8, c: i % 4 ? '#7d9a48' : '#d9b8ae' }); }
    kick();
  });
  function frame() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (let i = dots.length - 1; i >= 0; i--) {
      const d = dots[i]; d.x += d.vx; d.y += d.vy; d.vy += 0.025; d.a -= 0.016;
      if (d.a <= 0) { dots.splice(i, 1); continue; }
      ctx.globalAlpha = d.a; ctx.fillStyle = d.c; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 6.283); ctx.fill();
    }
    if (dots.length) requestAnimationFrame(frame); else { ctx.clearRect(0, 0, innerWidth, innerHeight); running = false; }
  }
}
