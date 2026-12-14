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
- **Editorial look:** cream paper, deep matcha ink and a blush accent, set in Cormorant Garamond with Inter.
- **Iced matcha, live:** the hero and the ritual section use an original WebGL shader (`ice.js`) showing ice cubes in milky matcha, with wet rims, froth and bubbles. They drift slowly and follow the mouse. If WebGL isn't available, a still image is shown instead.
- **Chasen cursor** with a fine matcha-powder trail. This is mouse-only.
- Line-by-line headline reveals, scroll reveals, a marquee, quick "Add to bag" on cards, fly-to-bag, and a sliding bag drawer.
- **Music, opt-in:** *Show Me How* by Men I Trust plays through SoundCloud's official embed of the band's own upload. Nothing loads until the visitor clicks the player.
- All motion switches off under `prefers-reduced-motion`.
- The **Essentials Kit** product image is an original illustration I made in SVG for this store.

## Project layout
```
index.html       page shell, header, cart drawer, footer
app.js           hash router and views: home, shop, product, story, thank-you
fx.js            reveals, fly-to-bag, whisk cursor
ice.js           WebGL iced-matcha texture
music.js         opt-in SoundCloud player
wix.js           Wix SDK client, product/cart/checkout calls, data mapping
config.js        WIX_CLIENT_ID (public)
sample-data.js   products for preview mode
styles.css       brand styles (El Messiri, &matcha greens and blush)
assets/          logo, bowl mark, pattern (from the brand book)
product-images/  product photos for the Wix catalog (packaging mockups)
```

## Credits
Brand identity, logo and packaging design: **Eva Razilov**. Packaging is shown on mockup templates. Font: [El Messiri](https://fonts.google.com/specimen/El+Messiri) (SIL Open Font License).
