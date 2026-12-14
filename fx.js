// Motion layer: iced matcha glass, scroll reveals, card tilt, fly-to-cart,
// whisk cursor with a matcha-powder trail. Everything here is decoration:
// it switches off for prefers-reduced-motion and on touch-only devices where it doesn't apply.

export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(pointer: fine)').matches;
let glassCount = 0;

// ---------- Iced matcha glass (SVG) ----------
// Options: cubes (number of ice cubes), straw (bool), fill (0..1 initial liquid level)
export function glass({ cubes = 4, straw = true, fill = 1, className = '' } = {}) {
  const id = `g${++glassCount}`;
  const cubeSpots = [
    [92, 118, -8], [150, 104, 10], [118, 168, 4], [168, 160, -12], [96, 212, 14], [150, 222, -6],
  ].slice(0, cubes);
  const bubbles = Array.from({ length: 9 }, (_, i) =>
    `<circle class="bubble" cx="${86 + ((i * 37) % 130)}" cy="${330 - (i % 3) * 18}" r="${1.6 + (i % 3)}" style="animation-delay:${(i * 0.55).toFixed(2)}s"/>`).join('');
  const drops = [[66, 150, 3], [232, 196, 2.4], [70, 262, 2], [226, 290, 3.2], [240, 120, 1.8], [80, 330, 2.4]]
    .map(([x, y, r]) => `<ellipse class="drop" cx="${x}" cy="${y}" rx="${r * 0.7}" ry="${r}"/>`).join('');

  return `
  <svg class="glass ${className}" viewBox="0 0 300 420" role="img" aria-label="An iced matcha latte with ice cubes" style="--fill:${fill}">
    <defs>
      <clipPath id="${id}-inside"><path d="M62 70 L238 70 L222 380 Q220 398 202 398 L98 398 Q80 398 78 380 Z"/></clipPath>
      <linearGradient id="${id}-matcha" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#b6e38f"/><stop offset=".35" stop-color="#5faa2f"/><stop offset="1" stop-color="#1f6a0c"/>
      </linearGradient>
      <linearGradient id="${id}-milk" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#e9f7df"/><stop offset="1" stop-color="#ffffff"/>
      </linearGradient>
      <linearGradient id="${id}-ice" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#ffffff" stop-opacity=".85"/><stop offset=".5" stop-color="#e8fff0" stop-opacity=".35"/><stop offset="1" stop-color="#ffffff" stop-opacity=".6"/>
      </linearGradient>
      <linearGradient id="${id}-shine" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
      </linearGradient>
    </defs>

    ${straw ? `<g class="straw"><rect x="168" y="8" width="16" height="300" rx="8" transform="rotate(12 176 160)" fill="#ffb9cd"/><rect x="171" y="8" width="4" height="300" rx="2" transform="rotate(12 176 160)" fill="#fff" opacity=".55"/></g>` : ''}

    <g clip-path="url(#${id}-inside)">
      <rect x="40" y="60" width="220" height="360" fill="rgba(255,255,255,.18)"/>
      <g class="liquid">
        <rect x="40" y="250" width="220" height="170" fill="url(#${id}-milk)"/>
        <g class="matcha-layer">
          <path class="wave" fill="url(#${id}-matcha)"
            d="M-200 128 q25 -12 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 L400 300 L-200 300 Z"/>
          <path class="swirl" d="M40 262 C 110 236, 170 290, 260 250 L260 300 L40 300 Z" fill="#cfeec0" opacity=".55"/>
        </g>
        ${bubbles}
      ${cubeSpots.map(([x, y, r], i) => `
        <g class="cube" style="--r:${r}deg;--d:${(i * 0.7).toFixed(1)}s">
          <rect x="${x}" y="${y}" width="58" height="54" rx="12" fill="url(#${id}-ice)" stroke="rgba(255,255,255,.9)" stroke-width="2"/>
          <path d="M${x + 10} ${y + 12} l14 0 M${x + 10} ${y + 12} l0 12" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".9"/>
          <rect x="${x + 30}" y="${y + 28}" width="16" height="12" rx="4" fill="#fff" opacity=".35"/>
        </g>`).join('')}
      </g>

    </g>

    <path d="M62 70 L238 70 L222 380 Q220 398 202 398 L98 398 Q80 398 78 380 Z" fill="none" stroke="rgba(255,255,255,.95)" stroke-width="4"/>
    <path d="M86 88 L98 372" stroke="url(#${id}-shine)" stroke-width="14" stroke-linecap="round" opacity=".8"/>
    <ellipse cx="150" cy="70" rx="88" ry="9" fill="none" stroke="rgba(255,255,255,.95)" stroke-width="3"/>
    <g class="drops">${drops}</g>
  </svg>`;
}

// ---------- Floating ice cubes for backgrounds ----------
export function floatingIce(n = 7) {
  return `<div class="float-ice" aria-hidden="true">${Array.from({ length: n }, (_, i) =>
    `<span style="--x:${(i * 137) % 100}%;--y:${(i * 61) % 100}%;--s:${36 + (i * 23) % 50}px;--t:${7 + (i % 4) * 2}s;--dl:${-i * 1.3}s"></span>`).join('')}</div>`;
}

// ---------- Scroll reveal + tilt ----------
let io;
export function enhance(root = document) {
  if (!io) {
    io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
  }
  root.querySelectorAll('[data-reveal]').forEach((el, i) => {
    el.style.setProperty('--i', el.dataset.reveal || i % 6);
    if (reduced) el.classList.add('in'); else io.observe(el);
  });
  if (!reduced && finePointer) root.querySelectorAll('.card').forEach(tilt);
  splitHeadline(root);
}

function tilt(card) {
  if (card.dataset.tilt) return;
  card.dataset.tilt = '1';
  card.addEventListener('pointermove', (e) => {
    const r = card.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    card.style.setProperty('--rx', `${(-y * 10).toFixed(2)}deg`);
    card.style.setProperty('--ry', `${(x * 12).toFixed(2)}deg`);
    card.style.setProperty('--gx', `${(x + 0.5) * 100}%`);
    card.style.setProperty('--gy', `${(y + 0.5) * 100}%`);
  });
  card.addEventListener('pointerleave', () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
}

function splitHeadline(root) {
  root.querySelectorAll('[data-split]:not(.split)').forEach((h) => {
    h.classList.add('split');
    h.innerHTML = h.textContent.split(' ').map((w, i) =>
      `<span class="w"><span style="--i:${i}">${w}</span></span>`).join(' ');
  });
}

// ---------- Hero glass follows the mouse a little ----------
export function parallax(el) {
  if (reduced || !finePointer || !el) return;
  window.addEventListener('pointermove', (e) => {
    const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
    el.style.transform = `rotate(${x * 6}deg) translate(${x * 18}px, ${y * 12}px)`;
  }, { passive: true });
}

// ---------- Scroll-driven pour ----------
export function pourOnScroll(section) {
  if (!section) return;
  const svg = section.querySelector('.glass');
  const steps = [...section.querySelectorAll('.step')];
  const update = () => {
    const r = section.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (innerHeight - r.top) / (r.height + innerHeight * 0.4)));
    svg.style.setProperty('--fill', p.toFixed(3));
    steps.forEach((s, i) => s.classList.toggle('on', p > (i + 0.6) / (steps.length + 0.6)));
  };
  update();
  addEventListener('scroll', update, { passive: true });
}

// ---------- Fly to cart ----------
export function flyToCart(img) {
  const target = document.getElementById('cartBtn');
  const badge = document.getElementById('cartCount');
  if (!img || !target) return;
  if (!reduced) {
    const a = img.getBoundingClientRect(), b = target.getBoundingClientRect();
    const ghost = img.cloneNode();
    Object.assign(ghost.style, { position: 'fixed', left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px`, borderRadius: '24px', zIndex: 50, pointerEvents: 'none', objectFit: 'cover' });
    document.body.appendChild(ghost);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    ghost.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: `translate(${dx * 0.6}px, ${dy * 0.2 - 80}px) scale(.45) rotate(-8deg)`, opacity: 0.95, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(.08) rotate(-18deg)`, opacity: 0.4 },
    ], { duration: 850, easing: 'cubic-bezier(.5,0,.3,1)' }).onfinish = () => ghost.remove();
  }
  setTimeout(() => { badge.classList.remove('pop'); void badge.offsetWidth; badge.classList.add('pop'); }, reduced ? 0 : 800);
}

// ---------- Whisk cursor + matcha powder trail ----------
export function cursor() {
  if (!finePointer) return;
  document.documentElement.classList.add('whisk-cursor');
  if (reduced) return;
  const c = document.createElement('canvas');
  c.className = 'powder';
  c.setAttribute('aria-hidden', 'true');
  document.body.appendChild(c);
  const ctx = c.getContext('2d');
  const dots = [];
  const size = () => { c.width = innerWidth * devicePixelRatio; c.height = innerHeight * devicePixelRatio; ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0); };
  size(); addEventListener('resize', size);
  let last = 0;
  addEventListener('pointermove', (e) => {
    const now = performance.now();
    if (now - last < 24) return; last = now;
    for (let i = 0; i < 2; i++) dots.push({ x: e.clientX + 4 + Math.random() * 6, y: e.clientY + 24 + Math.random() * 6, vx: (Math.random() - 0.5) * 0.6, vy: 0.4 + Math.random() * 0.8, r: 1 + Math.random() * 2.2, a: 0.7, hue: Math.random() < 0.25 ? '#ffb9cd' : '#4f9a22' });
  }, { passive: true });
  addEventListener('pointerdown', (e) => {
    for (let i = 0; i < 18; i++) { const t = (i / 18) * Math.PI * 2; dots.push({ x: e.clientX, y: e.clientY + 20, vx: Math.cos(t) * 2.4, vy: Math.sin(t) * 2.4 - 1, r: 1.5 + Math.random() * 2.5, a: 0.9, hue: i % 3 ? '#6fbf3a' : '#ffb9cd' }); }
  });
  (function frame() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (let i = dots.length - 1; i >= 0; i--) {
      const d = dots[i]; d.x += d.vx; d.y += d.vy; d.vy += 0.03; d.a -= 0.018;
      if (d.a <= 0) { dots.splice(i, 1); continue; }
      ctx.globalAlpha = d.a; ctx.fillStyle = d.hue; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
    }
    requestAnimationFrame(frame);
  })();
}
