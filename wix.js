// Data layer: everything that talks to Wix lives in this file.
//
// The SDK is loaded from a CDN with dynamic import(), so the site needs no build
// step and no npm install. It only loads when a Client ID is configured.
//
// Docs:
//   OAuthStrategy (visitor sessions)  https://dev.wix.com/docs/sdk/core-modules/sdk/oauth-strategy
//   Products (Catalog V3)             https://dev.wix.com/docs/sdk/backend-modules/stores/catalog-v3/products-v3/introduction
//   Current Cart                      https://dev.wix.com/docs/sdk/backend-modules/ecom/current-cart/introduction
//   Redirects (hosted checkout)       https://dev.wix.com/docs/sdk/backend-modules/redirects/redirects/introduction

import { WIX_CLIENT_ID } from './config.js';
import { SAMPLE_PRODUCTS } from './sample-data.js';

const STORES_APP_ID = '215238eb-22a5-4c36-9e7b-e7c08025e04e'; // Wix Stores' app ID, used in cart catalog references
const SESSION_KEY = 'matcha-wix-session';

export const isPreview = !WIX_CLIENT_ID;

let wix = null;      // the Wix client, created on first use
let sdk = null;      // loaded SDK modules
let catalog = null;  // 'V3' or 'V1', detected on first product query

async function client() {
  if (wix) return wix;
  const [core, stores, ecom, redirects] = await Promise.all([
    import('https://esm.sh/@wix/sdk@1'),
    import('https://esm.sh/@wix/stores@1'),
    import('https://esm.sh/@wix/ecom@1'),
    import('https://esm.sh/@wix/redirects@1'),
  ]);
  sdk = { media: core.media, stores, ecom, redirects };

  // Visitor tokens are kept in localStorage so the same cart survives reloads.
  let tokens;
  try { tokens = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null') || undefined; } catch { tokens = undefined; }

  wix = core.createClient({
    modules: {
      productsV3: stores.productsV3,
      products: stores.products,
      currentCart: ecom.currentCart,
      redirects: redirects.redirects,
    },
    auth: core.OAuthStrategy({ clientId: WIX_CLIENT_ID, tokens }),
  });
  return wix;
}

function saveSession() {
  try { localStorage.setItem(SESSION_KEY, JSON.stringify(wix.auth.getTokens())); } catch { /* storage unavailable */ }
}

// Wix images arrive as "wix:image://v1/..." strings or as objects with a url.
function imageUrl(img) {
  if (!img) return '';
  if (typeof img === 'object') return img.url || imageUrl(img.image || img.id);
  if (img.startsWith('http')) return img;
  try { return sdk.media.getImageUrl(img).url; } catch { return ''; }
}

// Wix descriptions can contain HTML (<p>, <br>), so render them as plain text.
const plainText = (html) => String(html || '')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ').trim();

const fromV3 = (p) => ({
  id: p._id,
  slug: p.slug,
  name: p.name,
  description: plainText(p.plainDescription || p.description),
  price: p.actualPriceRange?.minValue?.formattedAmount
    || (p.actualPriceRange?.minValue?.amount ? `${p.actualPriceRange.minValue.amount} ${p.currency || ''}`.trim() : ''),
  image: imageUrl(p.media?.main?.image || p.media?.main),
  variantId: p.variantsInfo?.variants?.[0]?._id,
});

const fromV1 = (p) => ({
  id: p._id,
  slug: p.slug,
  name: p.name,
  description: plainText(p.description),
  price: p.priceData?.formatted?.discountedPrice || p.priceData?.formatted?.price || '',
  image: imageUrl(p.media?.mainMedia?.image),
});

// ---------- Products ----------

export async function listProducts() {
  if (isPreview) return SAMPLE_PRODUCTS;
  const c = await client();
  // New Wix stores run Catalog V3. Older ones run V1. Try V3 first, fall back to V1.
  if (catalog !== 'V1') {
    try {
      const res = await c.productsV3.queryProducts({ fields: ['PLAIN_DESCRIPTION', 'CURRENCY'] }).limit(50).find();
      catalog = 'V3';
      saveSession();
      return res.items.map(fromV3);
    } catch (err) {
      if (catalog === 'V3') throw err;
      console.info('[&matcha] Catalog V3 query failed, trying V1:', err?.message || err);
    }
  }
  const res = await c.products.queryProducts().limit(50).find();
  catalog = 'V1';
  saveSession();
  return res.items.map(fromV1);
}

export async function getProduct(slug) {
  if (isPreview) return SAMPLE_PRODUCTS.find((p) => p.slug === slug) || null;
  const c = await client();
  if (!catalog) await listProducts();
  if (catalog === 'V3') {
    const res = await c.productsV3.getProductBySlug(slug, { fields: ['PLAIN_DESCRIPTION', 'CURRENCY'] });
    return res?.product ? fromV3(res.product) : null;
  }
  const res = await c.products.queryProducts().eq('slug', slug).find();
  return res.items[0] ? fromV1(res.items[0]) : null;
}

// ---------- Cart ----------

const previewCart = { items: [] };

function cartFromWix(cart) {
  return {
    items: (cart?.lineItems || []).map((li) => ({
      id: li._id,
      name: li.productName?.translated || li.productName?.original || 'Item',
      quantity: li.quantity,
      price: li.price?.formattedAmount || li.price?.amount || '',
      image: imageUrl(li.image),
    })),
    subtotal: cart?.subtotal?.formattedAmount || '',
  };
}

function previewTotals() {
  const sum = previewCart.items.reduce((s, i) => s + i.amount * i.quantity, 0);
  return { items: previewCart.items, subtotal: `₪${sum.toFixed(2)}` };
}

export async function getCart() {
  if (isPreview) return previewTotals();
  const c = await client();
  try {
    const cart = await c.currentCart.getCurrentCart();
    saveSession();
    return cartFromWix(cart);
  } catch (err) {
    // No cart yet is a normal 404 for a new visitor, not an error.
    if (String(err?.message || err).match(/not.?found|404|OWNED_CART_NOT_FOUND/i)) return { items: [], subtotal: '' };
    throw err;
  }
}

export async function addToCart(product, quantity = 1) {
  if (isPreview) {
    const existing = previewCart.items.find((i) => i.id === product.id);
    if (existing) existing.quantity += quantity;
    else previewCart.items.push({ id: product.id, name: product.name, quantity, price: product.price, amount: product.amount, image: product.image });
    return previewTotals();
  }
  const c = await client();
  const catalogReference = { appId: STORES_APP_ID, catalogItemId: product.id };
  if (catalog === 'V3' && product.variantId) catalogReference.options = { variantId: product.variantId };
  const { cart } = await c.currentCart.addToCurrentCart({ lineItems: [{ catalogReference, quantity }] });
  saveSession();
  return cartFromWix(cart);
}

export async function updateQuantity(lineItemId, quantity) {
  if (isPreview) {
    const item = previewCart.items.find((i) => i.id === lineItemId);
    if (item) item.quantity = quantity;
    previewCart.items = previewCart.items.filter((i) => i.quantity > 0);
    return previewTotals();
  }
  const c = await client();
  const { cart } = quantity > 0
    ? await c.currentCart.updateCurrentCartLineItemQuantity([{ _id: lineItemId, quantity }])
    : await c.currentCart.removeLineItemsFromCurrentCart([lineItemId]);
  saveSession();
  return cartFromWix(cart);
}

// Hands the visitor to Wix's hosted checkout, then back to this site.
export async function checkout() {
  if (isPreview) throw new Error('Checkout needs a Wix Client ID. Add it in config.js to try the real Wix checkout.');
  const c = await client();
  const { checkoutId } = await c.currentCart.createCheckoutFromCurrentCart({ channelType: 'WEB' });
  const back = location.origin + location.pathname;
  const { redirectSession } = await c.redirects.createRedirectSession({
    ecomCheckout: { checkoutId },
    callbacks: { postFlowUrl: back, thankYouPageUrl: `${back}#/thank-you` },
  });
  saveSession();
  location.href = redirectSession.fullUrl;
}
