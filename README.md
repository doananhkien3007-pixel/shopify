# Élan — Editorial Fashion Theme for Shopify

A complete Online Store 2.0 fashion theme built for UK, EU and US boutiques. Élan pairs a quiet-luxury editorial art direction (bright white, black, Playfair Display and Inter) with a conversion-focused commerce layer: mega menu, quick view, quick add, AJAX cart drawer, colour swatches, size guide, sticky add to bag, predictive search, filtering, recently viewed, recommendations, cross-sell and shop-the-look.

- **Version:** 1.2.0
- **Shopify Online Store 2.0:** JSON templates, sections everywhere, theme app blocks
- **No build step, no external JavaScript libraries:** one CSS file + one deferred JS file
- **Markets ready:** language and country/currency selectors (header, mobile drawer, footer)

---

## Quick start

- Open [the storefront preview](preview/home.html), [collection](preview/collection.html), [product](preview/index.html) or [bag](preview/checkout.html) directly in a browser. These local snapshots use sample products, system fonts and a simulated cart. They do not send orders, addresses, payments or newsletter signups.
- Upload `Elan-1.2.0.zip` as an unpublished theme. Only the Shopify directories belong in the archive. Store settings, products and menus come from Shopify.
- **Golden Hour** opens the homepage slideshow with a short campaign film. Use **Play Golden Hour campaign film** in the slide settings to show a still image instead.
- **Voucher signup** records email marketing consent through Shopify. Before advertising the offer, configure a discount in **Shopify Admin → Apps → Messaging → Automations → Welcome new subscribers with a discount email** and turn on the automation. Then enable **Show the welcome voucher offer** in the homepage section and match its copy to the discount. Until then, the section displays a newsletter signup. The standard automation can send to new subscribers who sign up through other storefront forms too.
- In **Collection slideshow**, choose images, links and an optional matching product for each slide. The original **Hero banner** remains available for video. In **Featured collection**, select a collection sorted newest first. The default uses the full catalogue.
- In **Collection list**, select your own collections and update the titles. Unassigned starter cards open the catalogue sorted by date, sales or the shop default. The header uses your existing main menu.
- Confirm the sample shipping threshold, returns period, care instructions, size chart, contact information and marketing copy before publishing. The progress bar is a display setting. Configure shipping rates and eligible markets in Shopify.

## 1. Audit of the reference theme (Horizon 4.5.1 export)

The supplied export was audited before any code was written.

**Retained concepts / patterns**
- Section-group based header and footer (`sections/header-group.json`, `sections/footer-group.json`) and OS 2.0 JSON templates.
- Shopify Markets localization forms (`{% form 'localization' %}`), route-based search and predictive search endpoint (`/search/suggest` with section rendering).
- Section Rendering API patterns for cart operations and product recommendations, font handling with `font_face: font_display: 'swap'`, standard meta/OG tags, native `<dialog>`-friendly focus behaviour.
- Storefront filtering objects (`collection.filters`, `filter.active_values`, price range values, URL add/remove links) and product recommendations intent (`related` / `complementary`).

**Replaced or rebuilt for design, performance and licensing clarity**
- The Horizon runtime (125 assets, 80+ locale bundles, theme-block rendering pipeline, dense CSS custom-property system) was **not copied**. Élan uses its own much leaner architecture so the visual identity, markup and motion are original and pages ship less code.
- Horizon's visual language (rounded pill buttons, generic utility styling) was replaced by a dedicated Design System (see §2).

**Gaps found in Horizon and added in Élan**
- Product Quick View modal, dedicated Size Guide, explicit Shop the Look section with metafield and collection sources, Recently Viewed section (card rendering via an alternate product template), cart cross-sell from a chosen collection, dedicated Lookbook, About, FAQ, Shipping & Returns templates, classic Customer Account templates (login, register, account, order, addresses, reset password, activate account), password and gift card templates.

---

## 2. Design System

| Token | Value / control |
| --- | --- |
| Page background | `#FFFFFF` |
| Soft surface | `#F6F6F6` |
| Text | `#101010` |
| Accent | `#000000` |
| Dark sections | `#0D0D0D` / `#FFFFFF` |
| Sale price | `#101010` |
| Headings | Playfair Display regular (theme setting) |
| Body / labels | Inter regular / medium (theme settings) |
| Layout | 1440 px content max, fluid gutters, generous editorial spacing |
| Radius | Square by default (0 px), adjustable for cards, buttons and inputs |
| Motion | Slow fade-and-rise reveals, soft image zoom, marquee, drawer/modal entrances; fully disabled for `prefers-reduced-motion` |

Change the palette in **Theme settings → Colors**. The slideshow, collection tiles and image-with-text sections use the original photos in colour by default.

---

## 3. Template map

| Page | Template | Notes |
| --- | --- | --- |
| Homepage | `templates/index.json` | Collection slideshow, featured products, collection list, image with text and service highlights. Shop the look, blog, marquee and newsletter are optional. |
| Collection | `templates/collection.json` | Minimal or image banner, sidebar/drawer filters, sort, active chips, pagination, recently viewed |
| Product | `templates/product.json` | Sticky media gallery, video/model support, zoom, swatches, size guide, sticky ATC, trust rows, description, metafield accordions, shop-the-look (metafield), complementary + related recommendations, recently viewed |
| Lookbook | `templates/page.lookbook.json` | Page hero, shoppable look, marquee, editorial lookbook grid |
| Search | `templates/search.json` | Search form, mixed results, empty state, popular searches, recently viewed |
| Cart | `templates/cart.json` | AJAX cart page, free-shipping progress, notes, summary, cross-sell, recently viewed |
| Checkout | Shopify hosted | The drawer and cart submit to Shopify. A legacy `page.checkout` assignment shows the bag without collecting personal details. |
| Customer account | `templates/customers/*.liquid` | Login, register, account dashboard, order detail, addresses (edit/add/delete), reset password, activate account |
| About | `templates/page.about.json` | Split hero, story, stats, craft, process, featured pieces, newsletter |
| Contact | `templates/page.contact.json` | Contact hero, form + client-care details, FAQ |
| FAQ | `templates/page.faq.json` | Accordion with FAQPage structured data |
| Shipping & Returns | `templates/page.shipping-returns.json` | At-a-glance cards, FAQ accordion, returns steps |
| Blog / Article | `templates/blog.json`, `templates/article.json` | Featured story, tags, grid, share buttons, related stories, BlogPosting JSON-LD |
| Other | `404.json`, `page.json`, `list-collections.json`, `password.liquid`, `gift_card.liquid` | |
| Utility | `templates/product.quick-view.liquid`, `templates/product.card.liquid` | `?view=quick-view` (quick view content), `?view=card` (recently viewed cards) |

### Assigning the designed page templates

1. **Online Store → Pages → Add page** (or edit an existing page).
2. Use these handles and choose the matching template in **Theme template**:
   - `about-us` or `about` → `page.about`
   - `contact` → `page.contact`
   - `faq` → `page.faq`
   - `shipping-returns` → `page.shipping-returns`
   - `lookbook` → `page.lookbook`
3. Checkout does not need a custom page. Add links to these pages in **Navigation** (`main-menu`, `footer`). Until a page exists, the theme falls back to built-in page links where possible.

---

## 4. Feature checklist

### Navigation & header
- **Mega menu** — top-level menu items with children open a full-width panel with columns, nested links and optional promo cards. Add promos in **Header → Mega menu promo** blocks and optionally target a menu item title.
- **Sticky header** — enable/disable in the Header section; it shrinks on scroll.
- **Transparent header on homepage** — overlays the hero; turns solid on scroll. Upload an inverse logo for best contrast.
- **Mobile drawer** — search, accordion submenus, secondary menu, account link, localization selectors, social links.
- **Localization** — language and country/currency selectors in header (≥1200 px), mobile drawer and footer. Enable markets/currencies in Shopify admin; the selectors appear automatically.

### Product discovery & conversion
- **Product Quick View** — opens from any product card; loaded through `?view=quick-view`; variant swatches, price, stock, quantity and AJAX add-to-bag work inside the modal.
- **Quick Add** — single-variant products add directly (AJAX); multi-variant products open Quick View.
- **AJAX Cart Drawer** — re-rendered via Section Rendering API, with free-shipping progress, quantity controls, remove, order note, upsell, applied discounts and checkout. Updates use the line item key so distinct configurations stay separate. The cart page also supports accelerated checkout when enabled.
- **Color Swatches** — option names containing `color, colour, couleur, farbe, colore, màu` (configurable in the Variant picker block) render as swatches. Swatch colour sources: native Shopify swatch (`value.swatch.color` / `swatch.image`) then built-in fashion colour mapping (`snippets/color-hex.liquid`). Colour dots also appear on product cards.
- **Size Guide** — modal from a Product block; includes editable HTML table (UK/EU/US + measurements) or a page override, plus footnote. Supports dynamic sources in the Theme Editor.
- **Media Gallery** — images, Shopify-hosted video, YouTube/Vimeo, 3D models, thumbnails below/left, swipe, arrows, counter, zoom modal.
- **Sticky Add to Cart** — appears after the main Add-to-bag button scrolls out of view; reflects selected variant, price and availability.
- **Predictive Search** — `/search/suggest` section rendering, debounce, abort handling, keyboard navigation, products + collections/articles/pages groups, popular searches.
- **Collection Filters & Sort** — desktop sidebar and mobile filter drawer, large and compact grid options, checkbox/boolean/price filters, colour filter dots, active chips, clear, sort. Configure filters in **Shopify admin → Online Store → Navigation → Collection and search filters**.
- **Recently Viewed** — stores handles in `localStorage`; cards are fetched through `product.card.liquid`; excludes the current product; works on product, collection, search and cart pages.
- **Related Products & Complementary Products** — two `product-recommendations` blocks with `related` and `complementary` intent. Complementary requires the Search & Discovery app.
- **Cross-sell / Upsell** — cart drawer and cart page show products from **Theme settings → Cart → Cart upsell collection**, excluding items already in the bag.
- **Shop the Look** — hotspot markers with product cards and quick add. Three sources: product blocks with X/Y positions, a **product list metafield** on the current product, or a collection (auto-positioned). The default product template uses the metafield source and hides itself when empty.
- **Free shipping progress bar** — threshold in **Theme settings → Cart**.

### Customer account & content
- Classic customer account templates: login (with recover password panel), register, account dashboard with order history and pagination, order detail, addresses (add/edit/delete), reset password, activate account. (New customer accounts are hosted by Shopify; these templates are used with classic customer accounts.)
- FAQ accordion with FAQPage JSON-LD, contact form with validation/error summary, journal with tags and featured story, article page with share/copy link and related stories.

### SEO & accessibility
- Canonical, title, meta description, Open Graph, Twitter cards; Organization + WebSite/SearchAction JSON-LD (home), Product JSON-LD, BlogPosting JSON-LD, FAQPage JSON-LD.
- Landmarks (`header`, `nav`, `main`, `footer`), skip link, focus-visible styles, labelled controls, native `<dialog>` focus trapping, `aria-expanded` on menus/search, reduced-motion support, decorative icons hidden from assistive tech.
- Responsive images with `srcset`/`sizes`, explicit dimensions, lazy loading below the fold, eager + `fetchpriority="high"` LCP images, one preloaded CSS file and one deferred JS file.

---

## 5. Metafields used (optional, with fallbacks)

| Product metafield | Type | Used by |
| --- | --- | --- |
| `custom.materials` | Rich text / multi-line text | “Materials & care” accordion on product template (fallback text is editable in the block) |
| `custom.shipping` | Rich text / multi-line text | “Shipping & returns” accordion |
| `custom.size_fit` | Rich text / multi-line text | “Size & fit” accordion |
| `custom.look_products` | Product list (products) | Product template “Shop the look” section |
| `custom.badge` | Single-line text | Optional custom badge on product cards |

Accordion namespace/key are configurable per block. Collection images use `collection.featured_image` / `collection.image`.

---

## 6. Theme Editor blocks & app blocks

- **Product information**: Vendor, Title, Price, Variant picker, Size guide, Buy buttons, Service promise (repeatable), Description, Accordion row (repeatable, metafield aware), Text, **App blocks**.
- **Apps** supports theme app blocks in an independent section with optional page-width alignment. Page content also accepts app blocks.
- Dynamic sources are supported by Shopify for text, richtext, image picker, product, collection, blog, page and URL settings throughout the theme.
- Header promos, footer menus/text/newsletter and every homepage/editorial section use blocks and settings — no code edits required.

---

## 7. Project structure

```
assets/            theme.css, theme.js
config/            settings_schema.json, settings_data.json
layout/            theme.liquid, password.liquid
locales/           en.default.json
sections/          header, footer, cart-drawer, announcement-bar, campaign, apps, hero, usp-bar,
                   collection-list, featured-collection, image-with-text, marquee,
                   shop-the-look, lookbook-grid, featured-blog, newsletter, rich-text,
                   highlights, page-hero, faq, contact-form, main-*, quick-view,
                   predictive-search, product-recommendations, recently-viewed,
                   header-group.json, footer-group.json
snippets/          product-card, price, variant-picker, cart-item, cart-totals, cart-upsell,
                   free-shipping-bar, localization-form, look-hotspot, icon,
                   meta-tags, structured-data, product-json-ld, address-fields, ...
templates/         JSON templates + alternate product templates + customers/*
```

---

## 8. Verification

Shopify Theme Check and JavaScript syntax checks passed locally. The offline previews were exercised in Chrome at 390 and 1366 px. The flow covered navigation, predictive search, slide controls, quick view, size changes, adding two products, quantity changes, removal, totals, filter navigation, size guide and the handoff button.

Before publishing, use an unpublished Shopify preview to verify real inventory, Shopify Markets, discounts, app blocks, payment buttons, delivery rates and checkout. The local demo cannot verify these services.

## 9. Images

The [image inventory](preview/IMAGES.md) lists the generated artwork and prompts. Catalogue samples are for preview and Theme Editor onboarding. Live product cards use Shopify product images. Replace the bundled campaign and editorial images with your own assets in the section settings as needed.
