# The Roots Print Store (concept demo)

An online print store concept for **The Roots (Ki Thied Tynrai)**, a creative and print studio in Mawlai, Shillong. It is about 70% modelled on the *build* of a typical Indian web-to-print store (Kraftix Digital: layout, page flow and configurator). The look, motion and every word and image are The Roots' own.

Live: https://jeremygideonbareh.github.io/the-roots-print-store/

## Run

```bash
npm install
npm run dev      # http://localhost:5178
npm run build    # static build in dist/, deployed to GitHub Pages by .github/workflows/deploy.yml
```

Pages use hash routes (`#/product/round-stickers`), so the static build works on GitHub Pages.

## Section map (reference build → The Roots)

| Reference pattern | The Roots version |
|---|---|
| Dark top bar, 8 mega-menus, search, WhatsApp, cart, login | Bar that is transparent over the hero photo and solid charcoal after it with The Roots' wordmark; menus for Stickers & Labels, Weddings, Event Printing, Cards & Stationery, Signage, Packaging, Bulk / B2B; mega panel with group list, product links and two product cards; drawer with accordions on phones |
| Solid orange hero with a big headline, three trust chips and a search box | A full-bleed photo hero whose structure and motion follow Adovasio (adovasio.it, Awwwards Site of the Day, 5 Mar 2026), with none of its images, words or code. A giant staggered serif headline, "Printed / for / every / *wedding.*", sits over The Roots' own Instagram photos; the last word and the photo cycle together (wedding, festival, stage, team). Paper confetti falls. On scroll the words part, an invitation-card print rises with the tagline, and the photo shrinks into a framed card on the oat page. Trust chips, search and "Shop now" sit in a bottom bar from the first frame. |
| Tabbed product rows ("starting at ₹…") | Bestsellers / Weddings / Events / Brands & Packaging tabs; cards rearrange with GSAP Flip; "Customise" slides up on hover |
| "Your local printer can't compete · Loved by 55,000+ brands" | "Your local printer, now online · Printing partners for Meghalaya MUN 2026" (a real, verifiable credit) with four trust tiles |
| Product video reel | "Made by The Roots" reel of their real jobs, drifting sideways with scroll; swipeable on phones |
| Footer columns | Shop / Help / The Roots columns, real contacts, and a scroll-built "Tynrai" wordmark |
| Product page: gallery, options, live GST total, dispatch date, Get Started → upload / design online / browse designs, benefits, tabs, related, sticky price bar | The same flow: size and material chips, quantity tiers with "Save x%", a total that rolls to its new value, "Ready by" date, start modal (Upload / Design with The Roots / Templates), WhatsApp quote, tabs, related products, sticky bar |
| Upload page, cart, login (OTP / Google), contact/track | Drag-and-drop upload with progress, cart drawer with fly-to-cart, email-code login and Google button, checkout with pickup in Mawlai or courier, an animated order-tracking timeline (the reference's tracking link is broken) |

## Additions of our own

- A loader built from The Roots' wordmark: a feathered sweep, a clay ring around the "THE" disc that fills as the first images load, then the mark flies into the header.
- Curtain page transitions carrying the mark.
- A "brand kit" scroll scene: stickers, cards, passes and badges drop onto one stack while their labels light up.
- Word-by-word heading reveals, clip-wipe image reveals, staggered cards, magnetic buttons, a scroll-velocity finishes marquee, a root line that draws through "How it works", and a scroll-scrubbed footer wordmark.
- Lenis smooth scrolling on desktop and native scrolling on phones. Motion is on for everyone, with a footer Motion On/Off switch that is remembered per browser.

## Assets and how they were made

- **Product mockups** (`public/img/products/*.webp`): modelled and rendered in **Blender 5.2** headless with Cycles, using `tools/render_products.py`. Every model is built from primitives in that script, on a shadow catcher with transparent film.
- **Printed artwork on the mockups** (`tools/art/*.png`): drawn with Pillow in `tools/make_art.py` using The Roots' wordmark and palette. Sample designs say "Your brand", "Your name" or "Your event" so nobody is misrepresented.
- **Photos** (`public/img/photos`): The Roots' own work from their public Instagram (@therootsshillong) and its co-posts, used for this preview only.
- **Logo**: The Roots' wordmark, lifted from their MMUN 2026 partner poster for the earlier demo.
- **Fonts**: DM Sans, Fraunces and JetBrains Mono (Google Fonts, open licences).
- Nothing (images, logo, copy, code) is taken from the reference site.

## Facts used and what is unconfirmed

- **Confirmed and public:**
  - Contact details are from therootsshillong.com.
  - The MMUN 2026 printing-partner credit is from @meghalaya_mun's post of 13 Sep 2026.
  - The SIFF 2026 set and the invitation cards come from The Roots' Instagram.
- **To be confirmed:** every price, minimum order and turnaround time. These are **sample values** from a simple tier model in `src/data/catalog.ts`, labelled as samples throughout the UI. Delivery charges, the product range and which jobs are printed in-house also need confirming.
- **Demo only:** login sends no email, uploads stay on the device, checkout takes no payment (Razorpay on the live build), and tracking is simulated.
