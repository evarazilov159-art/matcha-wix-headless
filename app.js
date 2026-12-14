// &matcha storefront: routing and rendering. Data comes from wix.js, motion from fx.js.
import * as store from './wix.js';
import * as fx from './fx.js';
import { music } from './music.js';

const $ = (sel, el = document) => el.querySelector(sel);
const main = $('#main');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- Notices ----------

function notice(html, kind = 'info') {
  const n = $('#notice');
  n.className = `notice ${kind}`;
  n.innerHTML = html;
  n.hidden = false;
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

const card = (p, i = 0) => `
  <article class="card" data-reveal="${i % 4}">
    <a class="card-link" href="#/product/${encodeURIComponent(p.slug)}">
      <div class="card-img"><img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" /></div>
      <div class="card-info"><h3>${esc(p.name)}</h3><p class="price">${esc(p.price)}</p></div>
    </a>
    <button class="quick" data-slug="${esc(p.slug)}" aria-label="Add ${esc(p.name)} to bag">Add to bag</button>
  </article>`;

const loading = () => `<div class="loading" aria-live="polite"><img src="assets/bowl-dark.png" alt="" /> Whisking…</div>`;

const marquee = (words) => {
  const run = words.map((w) => `<span>${w}</span><i>—</i>`).join('');
  return `<div class="marquee" aria-hidden="true"><div class="marquee-track">${run}${run}</div></div>`;
};

const iced = (cls = '', seed = 0) => `<div class="iced ${cls}"><canvas data-iced="${seed}" aria-hidden="true"></canvas><img class="iced-poster" src="assets/ice-poster.jpg" alt="" /></div>`;

let productCache = [];
async function products() { if (!productCache.length) productCache = await store.listProducts(); return productCache; }

async function startIced(root) {
  const canvases = root.querySelectorAll('canvas[data-iced]');
  if (!canvases.length) return;
  try {
    const { icedMatcha } = await import('./ice.js');
    canvases.forEach((c) => { if (icedMatcha(c, { seed: +c.dataset.iced })) c.closest('.iced').classList.add('live'); });
  } catch (err) { console.info('[&matcha] WebGL texture unavailable, showing the still image', err); }
}

function bindQuickAdd(root) {
  root.querySelectorAll('.quick').forEach((b) => b.addEventListener('click', async () => {
    const p = productCache.find((x) => x.slug === b.dataset.slug);
    if (!p) return;
    b.disabled = true; b.textContent = 'Adding…';
    try { renderCart(await store.addToCart(p, 1)); fx.flyToCart(b.closest('.card').querySelector('img')); b.textContent = 'Added'; }
    catch (err) { notice(explain(err), 'error'); b.textContent = 'Add to bag'; }
    setTimeout(() => { b.disabled = false; b.textContent = 'Add to bag'; }, 1400);
  }));
}

// ---------- Views ----------

async function viewHome() {
  document.body.classList.add('over-hero');
  main.innerHTML = `
    <section class="hero">
      ${iced('hero-bg', 0)}
      <div class="hero-shade"></div>
      <div class="hero-text">
        <p class="eyebrow" data-reveal="0">Iced ceremonial matcha</p>
        <h1 data-split>Matcha, <em>over ice.</em></h1>
        <p class="lead" data-reveal="2">Stone-ground in Kyoto, whisked to a silky foam and poured over ice. A quiet ritual with a bright finish.</p>
        <div class="cta" data-reveal="3">
          <a class="btn cream" href="#/shop">Shop matcha</a>
          <a class="btn outline-cream" href="#/ritual">The ritual</a>
        </div>
      </div>
      <a class="scroll-cue" href="#intro" aria-label="Scroll down"><span></span></a>
    </section>

    <section class="intro" id="intro">
      <p class="label" data-reveal="0">&amp;matcha</p>
      <p class="statement" data-split>We take the time-honoured ritual of ceremonial-grade matcha and give it a fresh, modern spin, for a quick boost or a mindful moment.</p>
    </section>

    <section class="section">
      <div class="section-head" data-reveal><h2>The collection</h2><a href="#/shop" class="link-line">Shop all</a></div>
      <div class="grid" id="featured">${loading()}</div>
    </section>

    ${marquee(['Whisked daily', 'Ceremonial grade', 'Shaken over ice', 'Stone-ground in Kyoto', 'Good energy, slowly'])}

    <section class="feature">
      <div class="feature-img" data-reveal="0"><img src="product-images/essentials-kit.jpg" alt="The &amp;matcha Essentials Kit: bamboo box, tin, chasen whisk, blush glass bowl, sifter and bamboo scoop" /></div>
      <div class="feature-text">
        <p class="label" data-reveal="0">New</p>
        <h2 data-split>The Essentials Kit</h2>
        <p data-reveal="2">Everything for the ritual, in one bamboo box. Our ceremonial tin, a hand-cut chasen on its stand, a blush glass pouring bowl, a fine sifter and a bamboo chashaku.</p>
        <ul class="contents" data-reveal="3"><li><span>Ceremonial matcha, 30 g</span><span>Tin</span></li><li><span>Chasen, 80 prongs</span><span>Bamboo</span></li><li><span>Katakuchi bowl</span><span>Blush glass</span></li><li><span>Sifter and chashaku</span><span>Steel, bamboo</span></li></ul>
        <a class="btn" href="#/product/matcha-essentials-kit" data-reveal="4">Shop the kit</a>
      </div>
    </section>

    ${ritualSection()}

    <section class="values">
      <div data-reveal="0"><span>01</span><h3>Quality &amp; tradition</h3><p>The finest ceremonial-grade leaves, so every sip is authentic and pure.</p></div>
      <div data-reveal="1"><span>02</span><h3>Modern ritual</h3><p>Tradition with a twist: bright flavours that keep matcha exciting.</p></div>
      <div data-reveal="2"><span>03</span><h3>Wellness &amp; balance</h3><p>A natural, clean lift to help you feel your best.</p></div>
      <div data-reveal="3"><span>04</span><h3>Sustainability</h3><p>Ethical sourcing and careful packaging, with every cup.</p></div>
    </section>`;
  fx.enhance(main);
  startIced(main);
  const list = await products();
  $('#featured').innerHTML = list.slice(0, 4).map(card).join('') || '<p>No products yet.</p>';
  fx.enhance($('#featured')); bindQuickAdd($('#featured'));
}

function ritualSection() {
  return `
    <section class="ritual" id="ritual">
      <div class="ritual-media" data-reveal="0">${iced('', 3)}<p class="caption">Ice, matcha, milk. Nothing else.</p></div>
      <div class="ritual-text">
        <p class="label" data-reveal="0">The ritual</p>
        <h2 data-split>Three steps to a better iced matcha</h2>
        <ol class="steps">
          <li data-reveal="1"><span>01</span><div><h3>Whisk</h3><p>Sift two scoops into the bowl, add a splash of cool water and whisk in a quick “M” until a fine foam forms.</p></div></li>
          <li data-reveal="2"><span>02</span><div><h3>Pour</h3><p>Fill a glass with cold milk, then pour the matcha over it and watch it fall through in slow green clouds.</p></div></li>
          <li data-reveal="3"><span>03</span><div><h3>Ice</h3><p>Add a generous handful of ice. Stir once, sip slowly.</p></div></li>
        </ol>
      </div>
    </section>`;
}

async function viewShop() {
  main.innerHTML = `
    <section class="page-head">
      <p class="label" data-reveal="0">Shop</p>
      <h1 data-split>All matcha</h1>
      <p data-reveal="2">Ceremonial tins, lattes, sparkling cans, the recipe book and the Essentials Kit.</p>
    </section>
    <section class="section"><div class="grid" id="all">${loading()}</div></section>`;
  fx.enhance(main);
  const list = await products();
  $('#all').innerHTML = list.map(card).join('') || '<p>No products yet. Add some in Wix Stores.</p>';
  fx.enhance($('#all')); bindQuickAdd($('#all'));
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
        <a class="back link-line" href="#/shop">Back to shop</a>
        <h1 data-split>${esc(p.name)}</h1>
        <p class="price big" data-reveal="1">${esc(p.price)}</p>
        <p class="desc" data-reveal="2">${esc(p.description)}</p>
        <div class="buy" data-reveal="3">
          <div class="stepper" role="group" aria-label="Quantity">
            <button type="button" data-q="-1" aria-label="One less">−</button>
            <input id="qty" type="number" min="1" max="20" value="1" aria-label="Quantity" />
            <button type="button" data-q="1" aria-label="One more">+</button>
          </div>
          <button class="btn wide" id="add"><span>Add to bag</span></button>
        </div>
        <ul class="details" data-reveal="4"><li><span>Grade</span><span>Ceremonial</span></li><li><span>Origin</span><span>Stone-ground in Kyoto</span></li><li><span>Best</span><span>Over ice, with cold milk</span></li></ul>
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
      const qty = Math.max(1, Math.min(20, parseInt($('#qty').value, 10) || 1));
      renderCart(await store.addToCart(p, qty));
      fx.flyToCart($('#pimg'));
      label.textContent = 'Added to bag';
      setTimeout(() => { label.textContent = 'Add to bag'; }, 1600);
    } catch (err) { notice(explain(err), 'error'); label.textContent = 'Add to bag'; }
    finally { btn.disabled = false; }
  });
}

function viewRitual() {
  main.innerHTML = `<div class="pad-top"></div>${ritualSection()}`;
  fx.enhance(main); startIced(main);
}

function viewStory() {
  main.innerHTML = `
    <section class="story">
      <p class="label" data-reveal="0">Our story</p>
      <img class="story-logo" src="assets/logo-dark.png" alt="&amp;matcha" data-reveal="1" />
      <p class="statement" data-split>At &amp;matcha, we’re on a mission to transform the way you experience matcha.</p>
      <p data-reveal="2">Our vision is to make matcha something you look forward to, whether it’s a quick boost or a mindful moment. By infusing every cup with wellness, fun and a sense of adventure, we’re crafting an experience rooted in tradition and bright with modern energy.</p>
      <p data-reveal="3">It’s matcha, reimagined for those who crave something a little different.</p>
      <a class="btn" href="#/shop" data-reveal="4">Find your &amp;matcha</a>
    </section>`;
  fx.enhance(main);
}

function viewThanks() {
  main.innerHTML = `
    <section class="story">
      <img src="assets/bowl-dark.png" alt="" width="72" data-reveal="0" />
      <h1 data-split>Thank you so matcha.</h1>
      <p data-reveal="2">Your order is in. A confirmation is on its way to your inbox.</p>
      <a class="btn" href="#/shop" data-reveal="3">Keep browsing</a>
    </section>`;
  fx.enhance(main);
}

// ---------- Cart drawer ----------

function renderCart(cart) {
  const count = cart.items.reduce((s, i) => s + i.quantity, 0);
  $('#cartCount').textContent = count;
  const body = $('#cartBody');
  if (!cart.items.length) { body.innerHTML = `<div class="empty"><img src="assets/bowl-dark.png" alt="" width="56" /><p>Your bag is empty.</p><a class="btn" href="#/shop">Shop matcha</a></div>`; return; }
  body.innerHTML = `
    <ul class="lines">
      ${cart.items.map((i) => `
        <li>
          ${i.image ? `<img src="${esc(i.image)}" alt="" />` : ''}
          <div class="line-info"><strong>${esc(i.name)}</strong><span>${esc(i.price)}</span></div>
          <div class="qty" role="group" aria-label="Quantity for ${esc(i.name)}">
            <button data-id="${esc(i.id)}" data-q="${i.quantity - 1}" aria-label="One less">−</button>
            <span>${i.quantity}</span>
            <button data-id="${esc(i.id)}" data-q="${i.quantity + 1}" aria-label="One more">+</button>
          </div>
        </li>`).join('')}
    </ul>
    <div class="subtotal"><span>Subtotal</span><strong>${esc(cart.subtotal)}</strong></div>
    <button class="btn wide" id="checkout">Checkout</button>
    <p class="small">Shipping and taxes are calculated at checkout. Checkout is hosted by Wix.</p>`;
}

function openCart() { $('#cart').hidden = false; requestAnimationFrame(() => $('#cart').classList.add('open')); $('#cartClose').focus(); }
function closeCart() { $('#cart').classList.remove('open'); setTimeout(() => { $('#cart').hidden = true; }, fx.reduced ? 0 : 280); $('#cartBtn').focus(); }

$('#cartBtn').addEventListener('click', openCart);
$('#cartClose').addEventListener('click', closeCart);
$('#cart').addEventListener('click', async (e) => {
  if (e.target.id === 'cart') return closeCart();
  if (e.target.closest('a')) return closeCart();
  const q = e.target.closest('button[data-id]');
  if (q) {
    q.disabled = true;
    try { renderCart(await store.updateQuantity(q.dataset.id, Number(q.dataset.q))); }
    catch (err) { notice(explain(err), 'error'); }
    return;
  }
  if (e.target.id === 'checkout') {
    e.target.disabled = true; e.target.textContent = 'Opening Wix checkout…';
    try { await store.checkout(); }
    catch (err) { notice(explain(err), 'error'); e.target.disabled = false; e.target.textContent = 'Checkout'; }
  }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#cart').hidden) closeCart(); });

// ---------- Header on scroll ----------
addEventListener('scroll', () => document.body.classList.toggle('scrolled', scrollY > 40), { passive: true });

// ---------- Router ----------

async function route() {
  const [, page, arg] = (location.hash || '#/').split('/');
  document.title = '&matcha · ceremonial matcha, over ice';
  document.body.classList.remove('over-hero');
  document.querySelectorAll('.topbar nav a').forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#/${page || ''}`));
  main.classList.remove('enter'); void main.offsetWidth; main.classList.add('enter');
  try {
    if (page === 'shop') await viewShop();
    else if (page === 'product' && arg) await viewProduct(decodeURIComponent(arg));
    else if (page === 'story') viewStory();
    else if (page === 'ritual') viewRitual();
    else if (page === 'thank-you') viewThanks();
    else await viewHome();
  } catch (err) {
    notice(explain(err), 'error');
  }
  window.scrollTo(0, 0);
  document.body.classList.toggle('scrolled', scrollY > 40);
}

window.addEventListener('hashchange', route);

if (store.isPreview) {
  notice('<strong>Preview mode:</strong> showing sample products. Add your Wix Client ID in <code>config.js</code> to load the real catalog, cart and checkout.', 'info');
}
fx.cursor();
music();
route();
store.getCart().then(renderCart).catch((err) => notice(explain(err), 'error'));
