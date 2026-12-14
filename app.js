// &matcha storefront: routing and rendering. Data comes from wix.js.
import * as store from './wix.js';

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

// ---------- Views ----------

const productCard = (p) => `
  <a class="card" href="#/product/${encodeURIComponent(p.slug)}">
    <div class="card-img"><img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" /></div>
    <div class="card-info">
      <h3>${esc(p.name)}</h3>
      <p class="price">${esc(p.price)}</p>
    </div>
  </a>`;

const loading = () => `<div class="loading" aria-live="polite"><img src="assets/bowl.png" alt="" /> Whisking…</div>`;

async function viewHome() {
  main.innerHTML = `
    <section class="hero">
      <div class="hero-text">
        <p class="eyebrow">Ceremonial grade · Made in Kyoto</p>
        <h1>Matcha, reimagined.</h1>
        <p class="lead">We take the time-honoured tradition of ceremonial-grade matcha and give it a fresh, playful spin, for a quick boost or a mindful moment.</p>
        <a class="btn" href="#/shop">Shop the collection</a>
      </div>
      <div class="hero-art" aria-hidden="true"><img src="assets/bowl.png" alt="" /></div>
    </section>
    <section class="section">
      <div class="section-head"><h2>Fresh from the whisk</h2><a href="#/shop">See all</a></div>
      <div class="grid" id="featured">${loading()}</div>
    </section>
    <section class="values">
      <div><h3>Quality &amp; tradition</h3><p>The finest ceremonial-grade leaves, so every sip is authentic and pure.</p></div>
      <div><h3>Innovation &amp; creativity</h3><p>Tradition with a modern twist: vibrant flavours that keep matcha exciting.</p></div>
      <div><h3>Wellness &amp; balance</h3><p>A natural, clean energy boost to help you feel your best.</p></div>
      <div><h3>Sustainability</h3><p>Ethical sourcing and eco-friendly practices, with every cup.</p></div>
    </section>`;
  const products = await store.listProducts();
  $('#featured').innerHTML = products.slice(0, 4).map(productCard).join('') || '<p>No products yet.</p>';
}

async function viewShop() {
  main.innerHTML = `
    <section class="section">
      <div class="section-head"><h1>Shop</h1></div>
      <div class="grid" id="all">${loading()}</div>
    </section>`;
  const products = await store.listProducts();
  $('#all').innerHTML = products.map(productCard).join('') || '<p>No products yet. Add some in Wix Stores.</p>';
}

async function viewProduct(slug) {
  main.innerHTML = `<section class="section">${loading()}</section>`;
  const p = await store.getProduct(slug);
  if (!p) { main.innerHTML = `<section class="section"><h1>Not found</h1><p><a href="#/shop">Back to the shop</a></p></section>`; return; }
  document.title = `${p.name} · &matcha`;
  main.innerHTML = `
    <section class="product">
      <div class="product-img"><img src="${esc(p.image)}" alt="${esc(p.name)}" /></div>
      <div class="product-info">
        <a class="back" href="#/shop">← Shop</a>
        <h1>${esc(p.name)}</h1>
        <p class="price big">${esc(p.price)}</p>
        <p class="desc">${esc(p.description)}</p>
        <div class="buy">
          <label for="qty">Quantity</label>
          <input id="qty" type="number" min="1" max="20" value="1" />
          <button class="btn" id="add">Add to cart</button>
        </div>
      </div>
    </section>`;
  $('#add').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true; btn.textContent = 'Adding…';
    try {
      const qty = Math.max(1, Math.min(20, parseInt($('#qty').value, 10) || 1));
      renderCart(await store.addToCart(p, qty));
      openCart();
    } catch (err) { notice(explain(err), 'error'); }
    finally { btn.disabled = false; btn.textContent = 'Add to cart'; }
  });
}

function viewStory() {
  main.innerHTML = `
    <section class="story">
      <img class="story-logo" src="assets/logo.png" alt="&amp;matcha" />
      <p>At &amp;matcha, we’re on a mission to transform the way you experience matcha.</p>
      <p>Our vision is to make matcha something you look forward to, whether it’s a quick boost or a mindful moment. By infusing every shot with wellness, fun and a sense of adventure, we’re crafting an experience that’s rooted in tradition and bursting with modern energy.</p>
      <p>It’s matcha, reimagined for those who crave something a little different, a little brighter, and a lot more exciting.</p>
      <a class="btn" href="#/shop">Find your &amp;matcha</a>
    </section>`;
}

function viewThanks() {
  main.innerHTML = `
    <section class="story">
      <img src="assets/bowl.png" alt="" width="96" />
      <h1>Thank you so Matcha!</h1>
      <p>Your order is in. A confirmation is on its way to your inbox.</p>
      <a class="btn" href="#/shop">Keep browsing</a>
    </section>`;
}

// ---------- Cart drawer ----------

let lastCart = { items: [], subtotal: '' };

function renderCart(cart) {
  lastCart = cart;
  const count = cart.items.reduce((s, i) => s + i.quantity, 0);
  $('#cartCount').textContent = count;
  const body = $('#cartBody');
  if (!cart.items.length) { body.innerHTML = `<p class="empty">Your cart is empty.</p><a class="btn ghost" href="#/shop">Go to the shop</a>`; return; }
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

function openCart() { $('#cart').hidden = false; $('#cartClose').focus(); }
function closeCart() { $('#cart').hidden = true; $('#cartBtn').focus(); }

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

// ---------- Router ----------

async function route() {
  const [, page, arg] = (location.hash || '#/').split('/');
  document.title = '&matcha · matcha, reimagined';
  document.querySelectorAll('.topbar nav a').forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#/${page || ''}`));
  try {
    if (page === 'shop') await viewShop();
    else if (page === 'product' && arg) await viewProduct(decodeURIComponent(arg));
    else if (page === 'story') viewStory();
    else if (page === 'thank-you') viewThanks();
    else await viewHome();
  } catch (err) {
    notice(explain(err), 'error');
    main.innerHTML = '';
  }
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', route);

if (store.isPreview) {
  notice('<strong>Preview mode:</strong> showing sample products. Add your Wix Client ID in <code>config.js</code> to load the real catalog, cart and checkout.', 'info');
}
route();
store.getCart().then(renderCart).catch((err) => notice(explain(err), 'error'));
