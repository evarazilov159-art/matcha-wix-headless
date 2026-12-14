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

const productCard = (p, i = 0) => `
  <a class="card" href="#/product/${encodeURIComponent(p.slug)}" data-reveal="${i % 4}">
    <div class="card-img"><img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" /><span class="glare" aria-hidden="true"></span></div>
    <div class="card-info">
      <h3>${esc(p.name)}</h3>
      <p class="price">${esc(p.price)}</p>
    </div>
  </a>`;

const loading = () => `<div class="loading" aria-live="polite"><img src="assets/bowl.png" alt="" /> Whisking…</div>`;

const marquee = (words) => {
  const run = words.map((w) => `<span>${w}</span><img src="assets/bowl.png" alt="" />`).join('');
  return `<div class="marquee" aria-hidden="true"><div class="marquee-track">${run}${run}</div></div>`;
};

// ---------- Views ----------

async function viewHome() {
  main.innerHTML = `
    <section class="hero">
      ${fx.floatingIce(8)}
      <div class="hero-text">
        <p class="eyebrow" data-reveal="0">Ceremonial grade · Made in Kyoto</p>
        <h1 data-split>Matcha, reimagined. Over ice.</h1>
        <p class="lead" data-reveal="2">We take the time-honoured tradition of ceremonial-grade matcha and give it a fresh, playful spin, for a quick boost or a mindful moment.</p>
        <div class="cta" data-reveal="3">
          <a class="btn" href="#/shop">Shop the collection</a>
          <a class="btn ghost" href="#/story">Our story</a>
        </div>
      </div>
      <div class="hero-art"><div class="halo"></div><div class="glass-wrap" id="heroGlass">${fx.glass({ cubes: 5 })}</div></div>
    </section>

    ${marquee(['Whisked daily', 'Ceremonial grade', 'Shaken over ice', 'Made in Kyoto', 'Good energy only'])}

    <section class="section">
      <div class="section-head" data-reveal><h2>Fresh from the whisk</h2><a href="#/shop" class="link-arrow">See all</a></div>
      <div class="grid" id="featured">${loading()}</div>
    </section>

    <section class="pour" id="pour">
      ${fx.floatingIce(6)}
      <div class="pour-sticky">
        <div class="pour-glass">${fx.glass({ cubes: 4, fill: 0 })}</div>
        <ol class="steps">
          <li class="step"><span>01</span><h3>Whisk</h3><p>Two scoops of ceremonial matcha, a splash of water, a quick “M” with the chasen until it foams.</p></li>
          <li class="step"><span>02</span><h3>Pour</h3><p>Cold milk first, then the matcha on top, so it falls through in slow green clouds.</p></li>
          <li class="step"><span>03</span><h3>Ice</h3><p>A handful of cubes and a pink straw. Sip before it settles.</p></li>
        </ol>
      </div>
    </section>

    <section class="values">
      <div data-reveal="0"><h3>Quality &amp; tradition</h3><p>The finest ceremonial-grade leaves, so every sip is authentic and pure.</p></div>
      <div data-reveal="1"><h3>Innovation &amp; creativity</h3><p>Tradition with a modern twist: vibrant flavours that keep matcha exciting.</p></div>
      <div data-reveal="2"><h3>Wellness &amp; balance</h3><p>A natural, clean energy boost to help you feel your best.</p></div>
      <div data-reveal="3"><h3>Sustainability</h3><p>Ethical sourcing and eco-friendly practices, with every cup.</p></div>
    </section>`;
  fx.enhance(main);
  fx.parallax($('#heroGlass'));
  fx.pourOnScroll($('#pour'));
  const products = await store.listProducts();
  $('#featured').innerHTML = products.slice(0, 4).map(productCard).join('') || '<p>No products yet.</p>';
  fx.enhance($('#featured'));
}

async function viewShop() {
  main.innerHTML = `
    <section class="page-head">
      ${fx.floatingIce(5)}
      <h1 data-split>The shop</h1>
      <p data-reveal="1">Tins, lattes, sparkling cans and the recipe book. Everything ships cold-hearted and warm-wrapped.</p>
    </section>
    <section class="section">
      <div class="grid" id="all">${loading()}</div>
    </section>`;
  fx.enhance(main);
  const products = await store.listProducts();
  $('#all').innerHTML = products.map(productCard).join('') || '<p>No products yet. Add some in Wix Stores.</p>';
  fx.enhance($('#all'));
}

async function viewProduct(slug) {
  main.innerHTML = `<section class="section">${loading()}</section>`;
  const p = await store.getProduct(slug);
  if (!p) { main.innerHTML = `<section class="section"><h1>Not found</h1><p><a href="#/shop">Back to the shop</a></p></section>`; return; }
  document.title = `${p.name} · &matcha`;
  main.innerHTML = `
    <section class="product">
      <div class="product-img" data-reveal="0">${fx.floatingIce(4)}<img id="pimg" src="${esc(p.image)}" alt="${esc(p.name)}" /></div>
      <div class="product-info">
        <a class="back" href="#/shop">← Shop</a>
        <h1 data-split>${esc(p.name)}</h1>
        <p class="price big" data-reveal="1">${esc(p.price)}</p>
        <p class="desc" data-reveal="2">${esc(p.description)}</p>
        <div class="buy" data-reveal="3">
          <div class="stepper" role="group" aria-label="Quantity">
            <button type="button" data-q="-1" aria-label="One less">−</button>
            <input id="qty" type="number" min="1" max="20" value="1" aria-label="Quantity" />
            <button type="button" data-q="1" aria-label="One more">+</button>
          </div>
          <button class="btn" id="add"><span>Add to cart</span></button>
        </div>
        <ul class="perks" data-reveal="4"><li>Ceremonial grade</li><li>Stone-ground</li><li>Best over ice</li></ul>
      </div>
    </section>`;
  fx.enhance(main);
  main.querySelectorAll('[data-q]').forEach((b) => b.addEventListener('click', () => {
    const q = $('#qty'); q.value = Math.max(1, Math.min(20, (parseInt(q.value, 10) || 1) + Number(b.dataset.q)));
  }));
  $('#add').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true; btn.querySelector('span').textContent = 'Adding…';
    try {
      const qty = Math.max(1, Math.min(20, parseInt($('#qty').value, 10) || 1));
      const cart = await store.addToCart(p, qty);
      fx.flyToCart($('#pimg'));
      renderCart(cart);
      btn.querySelector('span').textContent = 'Added ✓';
      setTimeout(() => { btn.querySelector('span').textContent = 'Add to cart'; }, 1600);
    } catch (err) { notice(explain(err), 'error'); btn.querySelector('span').textContent = 'Add to cart'; }
    finally { btn.disabled = false; }
  });
}

function viewStory() {
  main.innerHTML = `
    <section class="story">
      ${fx.floatingIce(6)}
      <img class="story-logo" src="assets/logo.png" alt="&amp;matcha" data-reveal="0" />
      <p data-reveal="1">At &amp;matcha, we’re on a mission to transform the way you experience matcha.</p>
      <p data-reveal="2">Our vision is to make matcha something you look forward to, whether it’s a quick boost or a mindful moment. By infusing every shot with wellness, fun and a sense of adventure, we’re crafting an experience that’s rooted in tradition and bursting with modern energy.</p>
      <p data-reveal="3">It’s matcha, reimagined for those who crave something a little different, a little brighter, and a lot more exciting.</p>
      <div class="story-glass" data-reveal="4">${fx.glass({ cubes: 3 })}</div>
      <a class="btn" href="#/shop" data-reveal="5">Find your &amp;matcha</a>
    </section>`;
  fx.enhance(main);
}

function viewThanks() {
  main.innerHTML = `
    <section class="story">
      ${fx.floatingIce(6)}
      <img src="assets/bowl.png" alt="" width="96" data-reveal="0" />
      <h1 data-split>Thank you so Matcha!</h1>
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
  if (!cart.items.length) { body.innerHTML = `<div class="empty"><div class="empty-glass">${fx.glass({ cubes: 2, straw: false, fill: 0.15 })}</div><p>Your cart is empty.</p><a class="btn ghost" href="#/shop">Go to the shop</a></div>`; return; }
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
    <button class="btn wide" id="checkout">Checkout with Wix</button>
    <p class="small">Shipping and taxes are calculated at checkout.</p>`;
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
    catch (err) { notice(explain(err), 'error'); e.target.disabled = false; e.target.textContent = 'Checkout with Wix'; }
  }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#cart').hidden) closeCart(); });

// ---------- Header on scroll ----------
addEventListener('scroll', () => document.body.classList.toggle('scrolled', scrollY > 10), { passive: true });

// ---------- Router ----------

async function route() {
  const [, page, arg] = (location.hash || '#/').split('/');
  document.title = '&matcha · matcha, reimagined';
  document.querySelectorAll('.topbar nav a').forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#/${page || ''}`));
  main.classList.remove('enter'); void main.offsetWidth; main.classList.add('enter');
  try {
    if (page === 'shop') await viewShop();
    else if (page === 'product' && arg) await viewProduct(decodeURIComponent(arg));
    else if (page === 'story') viewStory();
    else if (page === 'thank-you') viewThanks();
    else await viewHome();
  } catch (err) {
    notice(explain(err), 'error');
  }
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', route);

if (store.isPreview) {
  notice('<strong>Preview mode:</strong> showing sample products. Add your Wix Client ID in <code>config.js</code> to load the real catalog, cart and checkout.', 'info');
}
fx.cursor();
music();
route();
store.getCart().then(renderCart).catch((err) => notice(explain(err), 'error'));
