// Motion layer: quiet, editorial. Scroll reveals, line-by-line headlines,
// fly-to-bag, and the chasen cursor with a fine matcha-powder trail.
// All of it switches off for prefers-reduced-motion.

export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(pointer: fine)').matches;

let io;
export function enhance(root = document) {
  if (!io) {
    io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
  }
  root.querySelectorAll('[data-split]:not(.split)').forEach((h) => {
    h.classList.add('split');
    // keep <em> intact: split on words of the plain text segments only
    const parts = [...h.childNodes].map((n) => n.nodeType === 3
      ? n.textContent.split(/(\s+)/).map((w) => (w.trim() ? `<span class="w"><span>${w}</span></span>` : w)).join('')
      : `<span class="w"><span>${n.outerHTML}</span></span>`);
    h.innerHTML = parts.join('');
    h.querySelectorAll('.w > span').forEach((s, i) => s.style.setProperty('--i', i));
  });
  root.querySelectorAll('[data-reveal], [data-split]').forEach((el) => {
    if (el.dataset.reveal) el.style.setProperty('--d', el.dataset.reveal);
    if (reduced) el.classList.add('in'); else io.observe(el);
  });
}

export function flyToCart(img) {
  const target = document.getElementById('cartBtn');
  const badge = document.getElementById('cartCount');
  if (!target) return;
  if (img && !reduced) {
    const a = img.getBoundingClientRect(), b = target.getBoundingClientRect();
    const ghost = img.cloneNode();
    Object.assign(ghost.style, { position: 'fixed', left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px`, zIndex: 80, pointerEvents: 'none', objectFit: 'cover', borderRadius: '4px' });
    document.body.appendChild(ghost);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    ghost.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: `translate(${dx * 0.55}px, ${dy * 0.3 - 60}px) scale(.4)`, opacity: 0.95, offset: 0.6 },
      { transform: `translate(${dx}px, ${dy}px) scale(.06)`, opacity: 0.3 },
    ], { duration: 800, easing: 'cubic-bezier(.6,0,.25,1)' }).onfinish = () => ghost.remove();
  }
  setTimeout(() => { badge.classList.remove('pop'); void badge.offsetWidth; badge.classList.add('pop'); }, reduced || !img ? 0 : 760);
}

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
  let last = 0, running = false;
  const kick = () => { if (!running) { running = true; requestAnimationFrame(frame); } };
  addEventListener('pointermove', (e) => {
    const now = performance.now();
    if (now - last < 40) return; last = now;
    dots.push({ x: e.clientX + 6 + Math.random() * 4, y: e.clientY + 22 + Math.random() * 4, vx: (Math.random() - 0.5) * 0.3, vy: 0.3 + Math.random() * 0.5, r: 0.7 + Math.random() * 1.3, a: 0.55 });
    kick();
  }, { passive: true });
  addEventListener('pointerdown', (e) => {
    for (let i = 0; i < 14; i++) { const t = (i / 14) * Math.PI * 2; dots.push({ x: e.clientX + 4, y: e.clientY + 20, vx: Math.cos(t) * 1.6, vy: Math.sin(t) * 1.6 - 0.6, r: 1 + Math.random() * 1.6, a: 0.75 }); }
    kick();
  });
  function frame() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (let i = dots.length - 1; i >= 0; i--) {
      const d = dots[i]; d.x += d.vx; d.y += d.vy; d.vy += 0.02; d.a -= 0.014;
      if (d.a <= 0) { dots.splice(i, 1); continue; }
      ctx.globalAlpha = d.a; ctx.fillStyle = '#6d8a2e'; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
    }
    if (dots.length) requestAnimationFrame(frame); else { running = false; ctx.clearRect(0, 0, innerWidth, innerHeight); }
  }
}
