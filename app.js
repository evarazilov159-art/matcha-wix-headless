// &matcha storefront: routing and rendering. Data: wix.js · motion: fx.js · music: playlists.js
import * as store from './wix.js';
import * as fx from './fx.js';
import { PLAYLISTS, player, launcher } from './playlists.js';

const $ = (sel, el = document) => el.querySelector(sel);
const main = $('#main');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let cleanup = () => {};

// ---------- Notices ----------
function notice(html, kind = 'info') {
  const n = $('#notice'); n.className = `notice ${kind}`; n.innerHTML = html; n.hidden = false;
}
function explain(err) {
  const msg = String(err?.message || err);
  console.error('[&matcha]', err);
  if (/fetch|network|Failed to load|import/i.test(msg)) return 'Couldn’t reach Wix. Check your connection and reload.';
  if (/redirect|domain|allowed/i.test(msg)) return 'Wix refused this site’s domain. Add it under Headless Settings → your OAuth app → Allowed domains.';
  if (/client.?id|unauthor|401|403/i.test(msg)) return 'Wix didn’t accept the Client ID. Check WIX_CLIENT_ID in config.js.';
  return `Something went wrong: ${esc(msg)}`;
}

// ---------- Pieces ----------
const productCard = (p, i = 0) => `
  <a class="card" href="#/product/${encodeURIComponent(p.slug)}" data-reveal="${i % 4}">
    <div class="card-img"><img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" /><span class="card-cta">View</span></div>
    <div class="card-info"><h3>${esc(p.name)}</h3><p class="price">${esc(p.price)}</p></div>
  </a>`;
const loading = () => `<div class="loading" aria-live="polite"><span></span><span></span><span></span></div>`;
const marquee = (words) => {
  const run = words.map((w) => `<span>${w}</span><i aria-hidden="true">✦</i>`).join('');
  return `<div class="marquee" aria-hidden="true"><div class="marquee-track">${run}${run}</div></div>`;
};
// Our own products first, the store's other products after
const ORDER = ['the-matcha-essentials-kit', 'ceremonial-grade-matcha', 'matcha-vanilla-latte', 'sparkling-matcha-6-pack', 'meet-your-matcha-the-recipe-book'];
const sortProducts = (ps) => [...ps].sort((a, b) => ((ORDER.indexOf(a.slug) + 1 || 99) - (ORDER.indexOf(b.slug) + 1 || 99)));

// ---------- Views ----------
async function viewHome() {
  main.innerHTML = `
    <section class="hero" id="hero">
      <div class="hero-bg" style="background-image:url(assets/img/iced-hero.jpg)"></div>
      <canvas class="hero-bubbles" aria-hidden="true"></canvas>
      <div class="hero-shade"></div>
      <div class="hero-text">
        <p class="eyebrow" data-reveal="0">Ceremonial grade · Kyoto</p>
        <h1 data-split>Matcha, <em>over ice.</em></h1>
        <p class="lead" data-reveal="2">Stone-ground ceremonial matcha, shaken cold and poured slow. Tradition, with a little more good energy.</p>
        <div class="cta" data-reveal="3">
          <a class="btn light" href="#/shop">Shop the collection</a>
          <a class="btn outline-light" href="#/playlists">♪ Morning playlist</a>
        </div>
      </div>
      <a class="scroll-cue" href="#favourites" aria-label="Scroll to products"><span></span></a>
    </section>

    ${marquee(['Whisked daily', 'Ceremonial grade', 'Shaken over ice', 'Stone-ground in Kyoto', 'Good energy only'])}

    <section class="section" id="favourites">
      <div class="section-head" data-reveal><p class="eyebrow">Shop</p><h2>Our favourites</h2><a href="#/shop" class="link-arrow">Shop all</a></div>
      <div class="grid" id="featured">${loading()}</div>
    </section>

    <section class="feature" data-reveal>
      <div class="feature-img"><img src="product-images/kit.jpg" alt="The &amp;matcha Essentials Kit: bamboo box, matcha tin, whisk, bowl, sifter and scoop" loading="lazy" /></div>
      <div class="feature-text">
        <p class="eyebrow">New</p>
        <h2>The Essentials Kit</h2>
        <p>Everything for the ritual in one bamboo box: a tin of ceremonial matcha, a hand-tied chasen, a speckled ceramic bowl, a fine sifter and a bamboo scoop.</p>
        <a class="btn" href="#/product/the-matcha-essentials-kit">Discover the kit</a>
      </div>
    </section>

    <section class="ritual">
      <div class="ritual-img" data-drift style="background-image:url(assets/img/iced-square.jpg)"></div>
      <div class="ritual-text">
        <p class="eyebrow" data-reveal>The ritual</p>
        <h2 data-reveal="1">Three steps to a <em>perfect</em> iced matcha</h2>
        <ol>
          <li data-reveal="2"><span>01</span><div><h3>Whisk</h3><p>Two scoops, a splash of water, a quick “M” with the chasen until it foams.</p></div></li>
          <li data-reveal="3"><span>02</span><div><h3>Pour</h3><p>Cold milk first. Matcha on top, falling through in slow green clouds.</p></div></li>
          <li data-reveal="4"><span>03</span><div><h3>Ice</h3><p>A glass full of cubes. Sip before it settles.</p></div></li>
        </ol>
      </div>
    </section>

    <section class="band" style="--img:url(assets/img/iced-band.jpg)">
      <div class="band-bg" data-drift></div>
      <blockquote data-reveal><p>“Good energy,<br><em>over ice.</em>”</p><cite>— the &amp;matcha house rule</cite></blockquote>
    </section>

    <section class="values">
      <div data-reveal="0"><span class="num">i.</span><h3>Quality &amp; tradition</h3><p>The finest ceremonial-grade leaves, authentic and pure.</p></div>
      <div data-reveal="1"><span class="num">ii.</span><h3>Innovation</h3><p>Tradition with a modern twist that keeps matcha exciting.</p></div>
      <div data-reveal="2"><span class="num">iii.</span><h3>Wellness</h3><p>A natural, clean energy boost to help you feel your best.</p></div>
      <div data-reveal="3"><span class="num">iv.</span><h3>Sustainability</h3><p>Ethical sourcing and eco-friendly practices, every cup.</p></div>
    </section>`;
  fx.enhance(main);
  fx.drift(main);
  cleanup = fx.hero($('#hero'));
  const products = sortProducts(await store.listProducts());
  $('#featured').innerHTML = products.slice(0, 4).map(productCard).join('') || '<p>No products yet.</p>';
  fx.enhance($('#featured'));
}

async function viewShop() {
  main.innerHTML = `
    <section class="page-head" style="--img:url(assets/img/iced-band.jpg)">
      <div class="page-head-bg" data-drift></div>
      <p class="eyebrow" data-reveal>The collection</p>
      <h1 data-split>Shop <em>&amp;matcha</em></h1>
    </section>
    <section class="section"><div class="grid" id="all">${loading()}</div></section>`;
  fx.enhance(main); fx.drift(main);
  const products = sortProducts(await store.listProducts());
  $('#all').innerHTML = products.map(productCard).join('') || '<p>No products yet.</p>';
  fx.enhance($('#all'));
}

async function viewProduct(slug) {
  main.innerHTML = `<section class="section pad-top">${loading()}</section>`;
  const p = await store.getProduct(slug);
  if (!p) { main.innerHTML = `<section class="section pad-top"><h1>Not found</h1><p><a href="#/shop">Back to the shop</a></p></section>`; return; }
  document.title = `${p.name} · &matcha`;
  main.innerHTML = `
    <section class="product">
      <div class="product-img" data-reveal="0"><img id="pimg" src="${esc(p.image)}" alt="${esc(p.name)}" /></div>
      <div class="product-info">
        <a class="back" href="#/shop">← The collection</a>
        <h1 data-split>${esc(p.name)}</h1>
        <p class="price big" data-reveal="1">${esc(p.price)}</p>
        <p class="desc" data-reveal="2">${esc(p.description)}</p>
        <div class="buy" data-reveal="3">
          <div class="stepper" role="group" aria-label="Quantity">
            <button type="button" data-q="-1" aria-label="One less">−</button>
            <input id="qty" type="number" min="1" max="20" value="1" aria-label="Quantity" />
            <button type="button" data-q="1" aria-label="One more">+</button>
          </div>
          <button class="btn grow" id="add"><span>Add to bag</span></button>
        </div>
        <details data-reveal="4"><summary>How to prepare</summary><p>Sift 2 g of matcha into a bowl, add 60 ml of water at 80°C and whisk in a quick “M” until frothy. Pour over ice and cold milk.</p></details>
        <details data-reveal="5"><summary>Shipping</summary><p>Demo store: checkout runs on Wix, with no payment provider connected.</p></details>
      </div>
    </section>`;
  fx.enhance(main);
  main.querySelectorAll('[data-q]').forEach((b) => b.addEventListener('click', () => {
    const q = $('#qty'); q.value = Math.max(1, Math.min(20, (parseInt(q.value, 10) || 1) + Number(b.dataset.q)));
  }));
  $('#add').addEventListener('click', async (e) => {
    const btn = e.currentTarget, label = btn.querySelector('span');
    btn.disabled = true; label.textContent = 'Adding…';
    try {
      const cart = await store.addToCart(p, Math.max(1, Math.min(20, parseInt($('#qty').value, 10) || 1)));
      fx.flyToCart($('#pimg')); renderCart(cart);
      label.textContent = 'Added to bag ✓'; setTimeout(() => { label.textContent = 'Add to bag'; }, 1800);
    } catch (err) { notice(explain(err), 'error'); label.textContent = 'Add to bag'; }
    finally { btn.disabled = false; }
  });
}

function viewPlaylists(initial) {
  if (initial) player.setList(initial);
  const render = () => {
    const key = player.list, pl = PLAYLISTS[key];
    main.querySelector('.pl-hero-bg.on')?.classList.remove('on');
    main.querySelector(`.pl-hero-bg[data-k="${key}"]`).classList.add('on');
    main.querySelector('.pl-hero').classList.toggle('moody', key === 'moody');
    main.querySelector('.pl-title').textContent = pl.title;
    main.querySelector('.pl-blurb').textContent = pl.blurb;
    main.querySelectorAll('.seg button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === key)));
    main.querySelector('.tracks').innerHTML = pl.tracks.map(([t, a, id], i) => `
      <li class="${player.list === key && player.index === i ? 'current' : ''}">
        <button class="track" data-i="${i}" aria-label="Play ${esc(t)} by ${esc(a)}">
          <span class="tn">${String(i + 1).padStart(2, '0')}</span>
          <span class="tt"><strong>${esc(t)}</strong><small>${esc(a)}</small></span>
          <span class="tp" aria-hidden="true">${player.list === key && player.index === i && player.playing ? '❚❚' : '▶'}</span>
        </button>
        <a class="tlink" href="https://open.spotify.com/track/${id}" target="_blank" rel="noopener" aria-label="Open ${esc(t)} in Spotify">↗</a>
      </li>`).join('');
  };
  main.innerHTML = `
    <section class="pl-hero">
      ${Object.entries(PLAYLISTS).map(([k, p]) => `<div class="pl-hero-bg" data-k="${k}" style="background-image:url(${p.image})"></div>`).join('')}
      <canvas class="hero-bubbles" aria-hidden="true"></canvas>
      <div class="hero-shade"></div>
      <div class="pl-hero-text">
        <p class="eyebrow">Playlists</p>
        <h1 class="pl-title"></h1>
        <p class="pl-blurb"></p>
        <div class="seg" role="group" aria-label="Choose a playlist">
          ${Object.entries(PLAYLISTS).map(([k, p]) => `<button data-k="${k}" aria-pressed="false">${p.short}</button>`).join('')}
        </div>
      </div>
    </section>
    <section class="section narrow">
      <div class="pl-head"><button class="btn" id="playAll">▶ Play from the top</button><p class="small">Plays through Spotify. Logged-in listeners hear full songs; everyone else hears 30-second previews.</p></div>
      <ol class="tracks"></ol>
    </section>`;
  render();
  const stopBubbles = fx.bubbles(main.querySelector('.hero-bubbles'));
  main.querySelector('.seg').addEventListener('click', (e) => { const k = e.target.closest('button')?.dataset.k; if (k) { player.setList(k); } });
  main.querySelector('.tracks').addEventListener('click', (e) => {
    const b = e.target.closest('.track'); if (!b) return;
    const i = Number(b.dataset.i);
    if (player.index === i && main.querySelector('li.current')) player.toggle(); else player.play(player.list, i);
  });
  $('#playAll').addEventListener('click', () => player.play(player.list, 0));
  const off = player.onChange(render);
  cleanup = () => { off(); stopBubbles(); };
}

function viewStory() {
  main.innerHTML = `
    <section class="story">
      <div class="story-img" data-reveal="0" style="background-image:url(assets/img/iced-square.jpg)"></div>
      <div class="story-text">
        <p class="eyebrow" data-reveal="0">Our story</p>
        <h1 data-split>Matcha, <em>reimagined.</em></h1>
        <p data-reveal="2">At &amp;matcha, we’re on a mission to transform the way you experience matcha.</p>
        <p data-reveal="3">We take the time-honoured tradition of ceremonial-grade matcha and give it a fresh, playful spin, so it’s something you look forward to, whether that’s a quick boost or a mindful moment.</p>
        <p data-reveal="4">Rooted in tradition, bursting with modern energy. Best enjoyed over ice, with the right song on.</p>
        <div class="cta" data-reveal="5"><a class="btn" href="#/shop">Shop the collection</a><a class="btn outline" href="#/playlists">♪ Our playlists</a></div>
      </div>
    </section>`;
  fx.enhance(main);
}

function viewThanks() {
  main.innerHTML = `
    <section class="story single">
      <div class="story-text">
        <p class="eyebrow" data-reveal="0">Order received</p>
        <h1 data-split>Thank you <em>so Matcha.</em></h1>
        <p data-reveal="2">A confirmation is on its way to your inbox.</p>
        <a class="btn" href="#/shop" data-reveal="3">Keep browsing</a>
      </div>
    </section>`;
  fx.enhance(main);
}

// ---------- Bag drawer ----------
function renderCart(cart) {
  $('#cartCount').textContent = cart.items.reduce((s, i) => s + i.quantity, 0);
  const body = $('#cartBody');
  if (!cart.items.length) { body.innerHTML = `<div class="empty"><p>Your bag is empty.</p><a class="btn outline" href="#/shop">Shop the collection</a></div>`; return; }
  body.innerHTML = `
    <ul class="lines">
      ${cart.items.map((i) => `
        <li>
          ${i.image ? `<img src="${esc(i.image)}" alt="" />` : '<span></span>'}
          <div class="line-info"><strong>${esc(i.name)}</strong><span>${esc(i.price)}</span>
            <div class="qty" role="group" aria-label="Quantity for ${esc(i.name)}">
              <button data-id="${esc(i.id)}" data-q="${i.quantity - 1}" aria-label="One less">−</button>
              <span>${i.quantity}</span>
              <button data-id="${esc(i.id)}" data-q="${i.quantity + 1}" aria-label="One more">+</button>
            </div>
          </div>
        </li>`).join('')}
    </ul>
    <div class="subtotal"><span>Subtotal</span><strong>${esc(cart.subtotal)}</strong></div>
    <button class="btn wide" id="checkout">Checkout with Wix</button>
    <p class="small center">Shipping and taxes are calculated at checkout.</p>`;
}
function openCart() { $('#cart').hidden = false; requestAnimationFrame(() => $('#cart').classList.add('open')); $('#cartClose').focus(); }
function closeCart() { $('#cart').classList.remove('open'); setTimeout(() => { $('#cart').hidden = true; }, fx.reduced ? 0 : 320); $('#cartBtn').focus(); }
$('#cartBtn').addEventListener('click', openCart);
$('#cartClose').addEventListener('click', closeCart);
$('#cart').addEventListener('click', async (e) => {
  if (e.target.id === 'cart') return closeCart();
  if (e.target.closest('a')) return closeCart();
  const q = e.target.closest('button[data-id]');
  if (q) { q.disabled = true; try { renderCart(await store.updateQuantity(q.dataset.id, Number(q.dataset.q))); } catch (err) { notice(explain(err), 'error'); } return; }
  if (e.target.id === 'checkout') {
    e.target.disabled = true; e.target.textContent = 'Opening Wix checkout…';
    try { await store.checkout(); } catch (err) { notice(explain(err), 'error'); e.target.disabled = false; e.target.textContent = 'Checkout with Wix'; }
  }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#cart').hidden) closeCart(); });

// ---------- Header state ----------
const setHeader = () => document.body.classList.toggle('scrolled', scrollY > 40 || !document.body.classList.contains('on-dark'));
addEventListener('scroll', setHeader, { passive: true });

// ---------- Router ----------
async function route() {
  cleanup(); cleanup = () => {};
  const raw = (location.hash || '#/').slice(2);
  const [path, query] = raw.split('?');
  const [page, arg] = path.split('/');
  document.title = '&matcha · matcha, over ice';
  document.body.classList.toggle('on-dark', ['', 'playlists'].includes(page || ''));
  setHeader();
  document.querySelectorAll('.topbar nav a').forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#/${page || ''}`));
  main.classList.remove('enter'); void main.offsetWidth; main.classList.add('enter');
  window.scrollTo(0, 0);
  try {
    if (page === 'shop') await viewShop();
    else if (page === 'product' && arg) await viewProduct(decodeURIComponent(arg));
    else if (page === 'playlists') viewPlaylists(query === 'moody' ? 'moody' : query === 'morning' ? 'morning' : null);
    else if (page === 'story') viewStory();
    else if (page === 'thank-you') viewThanks();
    else await viewHome();
  } catch (err) { notice(explain(err), 'error'); }
}
window.addEventListener('hashchange', route);

if (store.isPreview) notice('<strong>Preview mode:</strong> sample products. Add your Wix Client ID in <code>config.js</code> for the real catalog, bag and checkout.', 'info');
fx.cursor();
launcher();
route();
store.getCart().then(renderCart).catch((err) => notice(explain(err), 'error'));
