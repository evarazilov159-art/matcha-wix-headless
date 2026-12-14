# &matcha · a Wix Headless storefront

A small storefront for **&matcha**, a concept matcha brand I designed (logo, colours, packaging, pattern). The products, cart and checkout run on **Wix Headless**. The site itself is plain HTML, CSS and JavaScript, with **no build step and no dependencies to install**.

**Live site:** https://evarazilov159-art.github.io/matcha-wix-headless/

Browse the catalog, add to cart and continue to the Wix-hosted checkout. The demo store has no payment provider connected, so checkout stops at *"We can't accept online payments"*. Connecting one in the Wix dashboard is all a real store would need.

![&matcha home page, live on Wix data](docs/home.png)

## How it works

```
 Browser (this site)  ──►  Wix Headless (via @wix/sdk, OAuthStrategy)
   index.html               Stores  · products (Catalog V3, V1 fallback)
   app.js   views/router     eCommerce · current cart
   wix.js   data layer       Redirects · hosted Wix checkout
```

- **Auth:** `OAuthStrategy` with the project's **Client ID** creates an anonymous visitor session. The tokens are kept in `localStorage`, so the cart survives reloads. The Client ID is public by design, and there are no secrets in this repo.
- **Products:** `productsV3.queryProducts()` for Catalog V3 stores, with an automatic fallback to `products.queryProducts()` for V1 stores.
- **Cart:** `currentCart.addToCurrentCart()`, `updateCurrentCartLineItemQuantity()` and `removeLineItemsFromCurrentCart()`, using the Wix Stores app ID in the catalog reference.
- **Checkout:** `createCheckoutFromCurrentCart()` → `redirects.createRedirectSession()` sends the visitor to Wix's hosted checkout, then back to `#/thank-you`.
- **No build:** the SDK is loaded with `import()` from esm.sh, and only when a Client ID is set. Without one, the site runs in **preview mode** with sample products, so anyone can see the UI first.

All Wix calls live in [`wix.js`](wix.js), so the rest of the site never touches the SDK.

## Run it

**Preview mode (no Wix account needed):**
```bash
python3 -m http.server 8000      # or: npx serve
# open http://localhost:8000
```

**With your own Wix Headless project:**
1. Create a Headless project at [Wix Headless](https://dev.wix.com/docs/go-headless) and add **Wix Stores**.
2. Add a few products. The images in [`product-images/`](product-images) are ready to use.
3. Go to **Settings → Headless Settings → Create OAuth app**, copy the **Client ID**, and add your site's domain (for example `localhost:8000` or `you.github.io`) under **Allowed domains**.
4. Paste the Client ID into [`config.js`](config.js) and reload.

**Deploy:** it's a static site, so GitHub Pages works out of the box (**Settings → Pages → Deploy from branch `main`**).

## Design and motion

- **Editorial look:** cream paper, deep matcha ink, sage and blush, set in Cormorant Garamond with Manrope.
- **Iced matcha imagery:** full-bleed close-ups of ice in milky matcha (original generated images in `assets/img/`), with a slow zoom, mouse parallax and a light layer of rising bubbles.
- **Playlists tab:** "Our morning matcha playlist" (the default) and "Our moody matcha playlist", ten songs each. They play through Spotify's official embed in a player dock that stays open while you browse. Logged-in Spotify listeners hear full songs; everyone else hears 30-second previews.
- **Chasen cursor** with a fine matcha-powder trail (mouse only).
- Word-by-word headline reveals, scroll reveals, a marquee, card tilt, fly-to-bag and a sliding bag drawer.
- All motion switches off under `prefers-reduced-motion`.
- The Essentials Kit product image is an original SVG illustration made for this store.

## Project layout

```
index.html        page shell, header, bag drawer, footer
app.js            hash router and views: home, shop, product, playlists, story, thank-you
fx.js             reveals, hero parallax and bubbles, fly-to-bag, whisk cursor
playlists.js      the two playlists and the Spotify player dock
wix.js            Wix SDK client, product/cart/checkout calls, data mapping
config.js         WIX_CLIENT_ID (public)
sample-data.js    products for preview mode
styles.css        styles
assets/           logo, bowl mark, pattern, iced matcha images
product-images/   product images for the Wix catalog
```

## Credits
Brand identity, logo and packaging design: **Eva Razilov**. Packaging is shown on mockup templates. Fonts: Cormorant Garamond and Manrope (SIL Open Font License). Music streams from Spotify; no audio is hosted here.
