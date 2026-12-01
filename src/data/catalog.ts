// The Roots print store catalog. Product range follows what The Roots already print (wedding
// invitation cards, event IDs and booklets for MMUN 2026, welcome boards, signage) plus everyday
// print. PRICES ARE SAMPLES for the demo, built from a simple tier model; The Roots set real prices.

const base = import.meta.env.BASE_URL;
export const productImg = (id: string) => `${base}img/products/${id}.webp`;
export const photo = (id: string) => `${base}img/photos/${id}.webp`;
export const LOGO_INK = `${base}img/logo-ink.png`;
export const LOGO_LIGHT = `${base}img/logo-light.png`;

export const CONTACT = {
  whatsapp: '918974894165',
  phoneLabel: '+91 89748 94165',
  email: 'therootsshillong@gmail.com',
  address: 'Umshing Umjapung, Mawlai Mawkynroh, Shillong, Meghalaya',
  instagram: 'https://www.instagram.com/therootsshillong/',
  youtube: 'https://youtu.be/UGDZq2M1oo4',
  facebook: 'https://www.facebook.com/therootsshillong/',
  services: 'https://jeremygideonbareh.github.io/the-roots-shillong/',
};
export const wa = (text: string) => `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(text)}`;

export type CategoryId = 'stickers' | 'weddings' | 'events' | 'stationery' | 'signage' | 'packaging';

export const CATEGORIES: { id: CategoryId; name: string; blurb: string; groups: string[] }[] = [
  { id: 'stickers', name: 'Stickers & Labels', blurb: 'Round, die-cut and sheet stickers, and labels for your products.', groups: ['By shape', 'By material', 'Product labels'] },
  { id: 'weddings', name: 'Weddings & Invitations', blurb: 'Invitation suites, welcome boards and thank-you cards for your day.', groups: ['Invitations', 'Signage', 'Stationery'] },
  { id: 'events', name: 'Event Printing', blurb: 'IDs, handbooks, badges and backdrops for conferences, festivals and school events.', groups: ['Passes & IDs', 'Handbooks', 'Backdrops'] },
  { id: 'stationery', name: 'Cards & Stationery', blurb: 'Business cards, letterheads and envelopes that look like your brand.', groups: ['Business cards', 'Letterheads'] },
  { id: 'signage', name: 'Signage & Display', blurb: 'Posters and roll-up standees for shops, stages and stalls.', groups: ['Posters', 'Standees'] },
  { id: 'packaging', name: 'Packaging', blurb: 'Paper bags, boxes and hang tags for small brands and gifting.', groups: ['Bags', 'Boxes', 'Tags'] },
];

export type Option = { label: string; mult: number; note?: string };
export type Product = {
  id: string;
  name: string;
  category: CategoryId;
  group: string;
  tagline: string;
  images: string[]; // full URLs
  moq: number;
  days: number; // working days to ready after proof approval (sample)
  unit: string; // pcs, sheets, boards
  sizes: Option[];
  materials: Option[];
  finishes?: Option[];
  quantities: number[];
  /** sample price per unit at the first quantity tier, in rupees before GST */
  basePrice: number;
  realWork?: string; // a caption when the photo is The Roots' own work
  bulk?: boolean;
  tabs?: string[]; // home tab ids
  description: string;
  uses: string[];
  faqs: [string, string][];
};

const QTY_SMALL = [25, 50, 100, 200, 300, 500, 750, 1000, 2000, 5000];
const QTY_CARDS = [50, 100, 200, 300, 500, 1000, 2000, 5000];
const QTY_EVENT = [25, 50, 100, 200, 300, 500, 1000];
const QTY_FEW = [1, 2, 5, 10, 20, 50];

const STICKER_MATS: Option[] = [
  { label: 'Paper (matte)', mult: 1, note: 'Indoor, economical' },
  { label: 'Vinyl (waterproof)', mult: 1.45, note: 'Indoor & outdoor' },
  { label: 'Transparent', mult: 1.3, note: 'Clear background' },
  { label: 'Kraft paper', mult: 1.15, note: 'Natural, earthy look' },
];

const sharedFaqs: [string, string][] = [
  ['Will I see a proof before you print?', 'Yes. We send a digital proof by email or WhatsApp and only print after you approve it. Changes to the proof are free.'],
  ['Can I pick up my order?', 'Yes. Choose pickup at checkout and collect it from our studio in Mawlai, Shillong. Or choose courier delivery across Meghalaya, the North-East and the rest of India.'],
  ['What file should I upload?', 'A high-resolution PDF, PNG or JPG works best. Not sure your file is good enough? Upload it anyway and we will check it before printing.'],
  ['Do I get a GST invoice?', 'Yes, every order comes with a GST invoice.'],
];

export const PRODUCTS: Product[] = [
  {
    id: 'round-stickers', name: 'Round Stickers', category: 'stickers', group: 'By shape',
    tagline: 'Logo stickers and circle labels, full colour, from 25 pieces.',
    images: [productImg('stickers'), productImg('sheet'), productImg('diecut')],
    moq: 25, days: 3, unit: 'pcs', basePrice: 8,
    sizes: [{ label: '1.5" (3.8 cm)', mult: 0.8 }, { label: '2" (5 cm)', mult: 1 }, { label: '2.5" (6.3 cm)', mult: 1.25 }, { label: '3" (7.6 cm)', mult: 1.5 }, { label: '4" (10 cm)', mult: 2.1 }],
    materials: STICKER_MATS, quantities: QTY_SMALL, tabs: ['best', 'brands'],
    description: 'Round stickers for logos, packaging seals, giveaways and event branding. Printed in full colour and cut to shape, supplied on easy-peel sheets.',
    uses: ['Logo stickers for cafés and small brands', 'Seals for boxes, bags and envelopes', 'Event and college giveaways'],
    faqs: sharedFaqs,
  },
  {
    id: 'die-cut-stickers', name: 'Custom Shape Stickers', category: 'stickers', group: 'By shape',
    tagline: 'Cut to the outline of your logo or artwork.',
    images: [productImg('diecut'), productImg('stickers')],
    moq: 25, days: 4, unit: 'pcs', basePrice: 12,
    sizes: [{ label: '2" (5 cm)', mult: 1 }, { label: '3" (7.6 cm)', mult: 1.45 }, { label: '4" (10 cm)', mult: 2 }, { label: 'Custom size', mult: 1.6 }],
    materials: STICKER_MATS, quantities: QTY_SMALL, tabs: ['brands'],
    description: 'Stickers cut around the exact shape of your design, with a small border. Great for laptop stickers, merch and brand packs.',
    uses: ['Merch and fan stickers', 'Brand packs and goodie bags', 'Laptop and bottle stickers'],
    faqs: sharedFaqs,
  },
  {
    id: 'sticker-sheets', name: 'Sticker Sheets', category: 'stickers', group: 'By shape',
    tagline: 'Several designs on one sheet, each one kiss-cut to peel.',
    images: [productImg('sheet'), productImg('stickers')],
    moq: 25, days: 3, unit: 'sheets', basePrice: 22,
    sizes: [{ label: 'A6 (4" × 6")', mult: 1 }, { label: 'A5 (6" × 8")', mult: 1.6 }, { label: 'A4 (8" × 11")', mult: 2.6 }],
    materials: STICKER_MATS.slice(0, 2), quantities: QTY_SMALL, tabs: ['best'],
    description: 'Lay out as many stickers as you like on one sheet. Each one is kiss-cut so it peels off on its own.',
    uses: ['Planner and journal stickers', 'School and event kits', 'Product sample packs'],
    faqs: sharedFaqs,
  },
  {
    id: 'product-labels', name: 'Product Labels', category: 'stickers', group: 'Product labels',
    tagline: 'For jars, bottles and boxes. Waterproof options.',
    images: [productImg('labels'), productImg('stickers')],
    moq: 50, days: 4, unit: 'pcs', basePrice: 9,
    sizes: [{ label: '2" × 3"', mult: 1 }, { label: '3" × 4"', mult: 1.5 }, { label: '4" × 6"', mult: 2.2 }, { label: 'Custom size', mult: 1.8 }],
    materials: [{ label: 'Paper (matte)', mult: 1 }, { label: 'Waterproof vinyl', mult: 1.45 }, { label: 'Transparent', mult: 1.3 }],
    quantities: [50, 100, 200, 300, 500, 1000, 2000, 5000], tabs: ['brands'], bulk: true,
    description: 'Labels for honey, pickles, tea, candles, cosmetics and more. Waterproof vinyl holds up in the fridge and the kitchen.',
    uses: ['Jar and bottle labels', 'Tea, coffee and spice packs', 'Candles and cosmetics'],
    faqs: sharedFaqs,
  },
  {
    id: 'wedding-invitations', name: 'Wedding Invitation Cards', category: 'weddings', group: 'Invitations',
    tagline: 'Designed and printed in Shillong, with matching envelopes.',
    images: [photo('DQrJbURidEP_01'), productImg('thanks')],
    realWork: 'Invitation suite printed by The Roots',
    moq: 50, days: 7, unit: 'sets', basePrice: 45,
    sizes: [{ label: '5" × 7" flat card', mult: 1 }, { label: '6" × 8" flat card', mult: 1.25 }, { label: 'Folded card', mult: 1.6 }],
    materials: [{ label: 'Premium matte 350 gsm', mult: 1 }, { label: 'Textured card', mult: 1.3 }, { label: 'Foil accents', mult: 1.8 }],
    finishes: [{ label: 'With envelope', mult: 1 }, { label: 'With envelope + seal sticker', mult: 1.15 }],
    quantities: [50, 100, 150, 200, 300, 500], tabs: ['best', 'weddings'],
    description: 'Invitation suites for weddings, engagements and church celebrations. Send us your wording and photos, or let our designers create the whole suite.',
    uses: ['Wedding and engagement invitations', 'Church and family celebrations', 'Matching RSVP and thank-you cards'],
    faqs: [['Can you design it for us?', 'Yes. Choose "Design with The Roots" when you start, and our design team will work with you on WhatsApp.'], ...sharedFaqs],
  },
  {
    id: 'welcome-boards', name: 'Welcome Boards & Signage', category: 'weddings', group: 'Signage',
    tagline: 'Welcome signs, seating charts and stage boards for your venue.',
    images: [photo('DUfLLJik84Z_01'), photo('DYrqoZohmW__01')],
    realWork: 'Welcome boards by The Roots',
    moq: 1, days: 5, unit: 'boards', basePrice: 1400,
    sizes: [{ label: '18" × 24"', mult: 1 }, { label: '24" × 36"', mult: 1.6 }, { label: '36" × 48"', mult: 2.4 }],
    materials: [{ label: 'Foam board', mult: 1 }, { label: 'Sunboard', mult: 1.2 }, { label: 'Acrylic', mult: 2.6 }],
    quantities: QTY_FEW, tabs: ['weddings', 'events'],
    description: 'Welcome boards, seating charts, menu boards and stage signs for weddings, birthdays and events, made to match your theme.',
    uses: ['Wedding welcome signs', 'Seating charts and menus', 'Birthday and party boards'],
    faqs: sharedFaqs,
  },
  {
    id: 'thank-you-cards', name: 'Thank You Cards', category: 'weddings', group: 'Stationery',
    tagline: 'For guests, customers and orders going out the door.',
    images: [productImg('thanks')],
    moq: 50, days: 3, unit: 'pcs', basePrice: 9,
    sizes: [{ label: '3.5" × 2" (card size)', mult: 0.8 }, { label: '4" × 6"', mult: 1 }, { label: '5" × 7"', mult: 1.3 }],
    materials: [{ label: 'Matte 350 gsm', mult: 1 }, { label: 'Textured', mult: 1.25 }, { label: 'Kraft', mult: 1.1 }],
    quantities: QTY_CARDS, tabs: ['weddings', 'brands'],
    description: 'Thank-you cards for wedding guests or for small brands to tuck into every order.',
    uses: ['Wedding thank-you notes', 'Order inserts for online shops', 'Gift and hamper cards'],
    faqs: sharedFaqs,
  },
  {
    id: 'event-id-cards', name: 'Event ID Cards & Lanyards', category: 'events', group: 'Passes & IDs',
    tagline: 'Passes for delegates, staff, volunteers and press.',
    images: [productImg('idcard'), photo('DdO-jsHymsp_01')],
    realWork: 'The Roots were printing partners for Meghalaya MUN 2026',
    moq: 25, days: 4, unit: 'pcs', basePrice: 38,
    sizes: [{ label: 'CR80 card (credit-card size)', mult: 1 }, { label: '4" × 6" pass', mult: 1.2 }],
    materials: [{ label: 'PVC card', mult: 1 }, { label: 'Laminated paper', mult: 0.7 }],
    finishes: [{ label: 'With printed lanyard', mult: 1.4 }, { label: 'With plain lanyard', mult: 1.15 }, { label: 'Card only', mult: 1 }],
    quantities: QTY_EVENT, tabs: ['events', 'best'], bulk: true,
    description: 'Name passes and IDs for conferences, MUNs, festivals and school events, each printed with its own name and role.',
    uses: ['Conference and MUN delegates', 'Festival staff and volunteers', 'School and college events'],
    faqs: [['Can each card have a different name?', 'Yes. Send a spreadsheet of names and roles and we print each card separately at no extra cost.'], ...sharedFaqs],
  },
  {
    id: 'event-handbooks', name: 'Event Handbooks & Booklets', category: 'events', group: 'Handbooks',
    tagline: 'Programmes, delegate handbooks and brochures, printed and bound.',
    images: [productImg('booklet'), photo('DdO-jsHymsp_01')],
    realWork: 'Conference materials for Meghalaya MUN 2026',
    moq: 25, days: 6, unit: 'copies', basePrice: 95,
    sizes: [{ label: 'A5, 8 pages', mult: 1 }, { label: 'A5, 16 pages', mult: 1.7 }, { label: 'A4, 16 pages', mult: 2.6 }],
    materials: [{ label: 'Matte paper', mult: 1 }, { label: 'Gloss paper', mult: 1.05 }],
    finishes: [{ label: 'Stapled', mult: 1 }, { label: 'Perfect bound', mult: 1.5 }],
    quantities: QTY_EVENT, tabs: ['events'], bulk: true,
    description: 'Programmes, handbooks and brochures for conferences, festivals and school functions. Last-minute changes? We are a WhatsApp away.',
    uses: ['Conference and MUN handbooks', 'Festival programmes', 'School magazines and souvenirs'],
    faqs: sharedFaqs,
  },
  {
    id: 'pin-badges', name: 'Pin Badges', category: 'events', group: 'Passes & IDs',
    tagline: 'Round metal badges with your design.',
    images: [productImg('badges')],
    moq: 25, days: 4, unit: 'pcs', basePrice: 28,
    sizes: [{ label: '44 mm', mult: 1 }, { label: '58 mm', mult: 1.3 }, { label: '75 mm', mult: 1.7 }],
    materials: [{ label: 'Gloss', mult: 1 }, { label: 'Matte', mult: 1.05 }],
    quantities: QTY_EVENT, tabs: ['events'],
    description: 'Pin badges for campaigns, clubs, fan merch and events.',
    uses: ['Fan and club merch', 'Campaigns and awareness drives', 'Event giveaways'],
    faqs: sharedFaqs,
  },
  {
    id: 'event-backdrops', name: 'Event Backdrops & Press Walls', category: 'events', group: 'Backdrops',
    tagline: 'Stage backdrops, step-and-repeat walls and photo corners.',
    images: [photo('DXJqCPyielC_05'), photo('DXJqCPyielC_01'), photo('DXJqCPyielC_03')],
    realWork: 'Set built by The Roots for the Shillong International Film Festival 2026',
    moq: 1, days: 6, unit: 'backdrops', basePrice: 6500,
    sizes: [{ label: '8 ft × 8 ft', mult: 1 }, { label: '10 ft × 8 ft', mult: 1.25 }, { label: '20 ft × 10 ft', mult: 2.6 }],
    materials: [{ label: 'Flex banner', mult: 1 }, { label: 'Fabric (wrinkle-free)', mult: 1.5 }],
    finishes: [{ label: 'Print only', mult: 1 }, { label: 'Print + frame + setup in Shillong', mult: 1.9 }],
    quantities: [1, 2, 3, 4, 5], tabs: ['events'],
    description: 'Backdrops and press walls for festivals, launches and award nights, printed and, in Shillong, set up by our events team.',
    uses: ['Festival and film-night press walls', 'Stage backdrops', 'Photo corners for weddings'],
    faqs: sharedFaqs,
  },
  {
    id: 'business-cards', name: 'Business Cards', category: 'stationery', group: 'Business cards',
    tagline: 'Matte, gloss, textured or kraft. From 50 cards.',
    images: [productImg('cards')],
    moq: 50, days: 3, unit: 'pcs', basePrice: 4,
    sizes: [{ label: '3.5" × 2" standard', mult: 1 }, { label: 'Square 2.5"', mult: 1.1 }],
    materials: [{ label: 'Matte 350 gsm', mult: 1 }, { label: 'Gloss 350 gsm', mult: 1 }, { label: 'Textured', mult: 1.35 }, { label: 'Kraft', mult: 1.2 }],
    finishes: [{ label: 'Straight corners', mult: 1 }, { label: 'Rounded corners', mult: 1.1 }, { label: 'Spot UV logo', mult: 1.6 }],
    quantities: QTY_CARDS, tabs: ['best', 'brands'], bulk: true,
    description: 'Business cards printed on thick card, single or double sided, with optional rounded corners and spot UV.',
    uses: ['Shops, cafés and studios', 'Teams and offices', 'Freelancers and creatives'],
    faqs: sharedFaqs,
  },
  {
    id: 'letterheads', name: 'Letterheads & Envelopes', category: 'stationery', group: 'Letterheads',
    tagline: 'Branded A4 letterheads with matching envelopes.',
    images: [productImg('letterhead')],
    moq: 100, days: 4, unit: 'sheets', basePrice: 6,
    sizes: [{ label: 'A4 letterhead', mult: 1 }, { label: 'A4 + DL envelope set', mult: 2.2 }],
    materials: [{ label: '100 gsm bond', mult: 1 }, { label: '120 gsm premium', mult: 1.25 }],
    quantities: [100, 200, 500, 1000, 2000], tabs: ['brands'], bulk: true,
    description: 'Letterheads and envelopes for offices, schools, churches and organisations.',
    uses: ['Offices and organisations', 'Schools and colleges', 'Churches and societies'],
    faqs: sharedFaqs,
  },
  {
    id: 'posters', name: 'Posters', category: 'signage', group: 'Posters',
    tagline: 'A3 to A1, for gigs, shops and campaigns.',
    images: [productImg('poster')],
    moq: 1, days: 2, unit: 'pcs', basePrice: 140,
    sizes: [{ label: 'A3', mult: 1 }, { label: 'A2', mult: 1.8 }, { label: 'A1', mult: 3.2 }],
    materials: [{ label: 'Matte paper', mult: 1 }, { label: 'Gloss paper', mult: 1 }, { label: 'Waterproof synthetic', mult: 1.7 }],
    quantities: [1, 5, 10, 25, 50, 100], tabs: ['events', 'best'],
    description: 'Posters for concerts, football matches, shop windows and awareness campaigns.',
    uses: ['Gigs and concerts', 'Shop windows and menus', 'Campaigns and notices'],
    faqs: sharedFaqs,
  },
  {
    id: 'rollup-standees', name: 'Roll-up Standees', category: 'signage', group: 'Standees',
    tagline: 'Portable 3 ft × 6 ft banners with stand and bag.',
    images: [productImg('rollup')],
    moq: 1, days: 4, unit: 'standees', basePrice: 2400,
    sizes: [{ label: '3 ft × 6 ft', mult: 1 }, { label: '4 ft × 7 ft', mult: 1.35 }],
    materials: [{ label: 'Flex with stand', mult: 1 }, { label: 'Premium fabric with stand', mult: 1.4 }],
    quantities: [1, 2, 3, 5, 10], tabs: ['events'],
    description: 'Roll-up standees for stalls, receptions, college fests and product launches. Comes with a carry bag.',
    uses: ['Stalls and exhibitions', 'Receptions and stages', 'College fests and launches'],
    faqs: sharedFaqs,
  },
  {
    id: 'paper-bags', name: 'Custom Paper Bags', category: 'packaging', group: 'Bags',
    tagline: 'Kraft or white bags with your logo.',
    images: [productImg('bag')],
    moq: 100, days: 8, unit: 'bags', basePrice: 22,
    sizes: [{ label: 'Small 8" × 10"', mult: 1 }, { label: 'Medium 10" × 12"', mult: 1.25 }, { label: 'Large 12" × 15"', mult: 1.55 }],
    materials: [{ label: 'Brown kraft', mult: 1 }, { label: 'White kraft', mult: 1.1 }],
    quantities: [100, 200, 300, 500, 1000, 2000], tabs: ['brands'], bulk: true,
    description: 'Paper bags with twisted handles, printed with your logo. For boutiques, bakeries, cafés and events.',
    uses: ['Boutiques and gift shops', 'Bakeries and cafés', 'Event goodie bags'],
    faqs: sharedFaqs,
  },
  {
    id: 'mailer-boxes', name: 'Printed Mailer Boxes', category: 'packaging', group: 'Boxes',
    tagline: 'Sturdy boxes for online orders and gifting.',
    images: [productImg('box')],
    moq: 100, days: 10, unit: 'boxes', basePrice: 48,
    sizes: [{ label: 'Small 6" × 4" × 2"', mult: 1 }, { label: 'Medium 8" × 6" × 3"', mult: 1.35 }, { label: 'Large 10" × 8" × 4"', mult: 1.8 }],
    materials: [{ label: '3-ply corrugated', mult: 1 }],
    finishes: [{ label: 'Matte', mult: 1 }, { label: 'Gloss', mult: 1.05 }],
    quantities: [100, 200, 300, 500, 1000], tabs: ['brands'], bulk: true,
    description: 'Full-colour mailer boxes for online shops, subscription boxes and corporate gifting.',
    uses: ['Online shop orders', 'Gift hampers', 'Corporate gifting'],
    faqs: sharedFaqs,
  },
  {
    id: 'hang-tags', name: 'Hang Tags', category: 'packaging', group: 'Tags',
    tagline: 'Swing tags for clothing, crafts and gifts.',
    images: [productImg('tags')],
    moq: 50, days: 3, unit: 'pcs', basePrice: 6,
    sizes: [{ label: '2" × 3.5"', mult: 1 }, { label: '2.5" × 4"', mult: 1.2 }],
    materials: [{ label: 'Matte 350 gsm', mult: 1 }, { label: 'Kraft', mult: 1.1 }],
    finishes: [{ label: 'With string', mult: 1.15 }, { label: 'Tag only', mult: 1 }],
    quantities: QTY_CARDS, tabs: ['brands'],
    description: 'Hang tags for clothing labels, handmade products and gift packaging.',
    uses: ['Clothing and boutiques', 'Handmade and crafts', 'Gift packaging'],
    faqs: sharedFaqs,
  },
];

export const TABS: { id: string; name: string }[] = [
  { id: 'best', name: 'Bestsellers' },
  { id: 'weddings', name: 'Weddings' },
  { id: 'events', name: 'Events' },
  { id: 'brands', name: 'Brands & Packaging' },
];

export const byId = (id: string) => PRODUCTS.find((p) => p.id === id);

/** Sample price: per-unit price falls with quantity, scaled by size, material and finish. */
export function priceFor(p: Product, qty: number, size: number, mat: number, fin: number) {
  const tier = p.quantities.indexOf(qty);
  const discount = Math.pow(0.86, Math.max(0, tier)); // ~14% cheaper per unit at each step up
  const unit = p.basePrice * discount * p.sizes[size].mult * p.materials[mat].mult * (p.finishes ? p.finishes[fin].mult : 1);
  const subtotal = unit * qty;
  const gst = subtotal * 0.18;
  return { unit: unit * 1.18, subtotal, gst, total: subtotal + gst };
}

export const fromPrice = (p: Product) => priceFor(p, p.quantities[0], 0, 0, 0).total;

export const inr = (n: number, dp = 0) =>
  '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: dp, maximumFractionDigits: dp });

/** Next working day (Mon–Sat) after n working days, as "Fri 05 Dec". */
export function readyBy(days: number) {
  const d = new Date();
  let left = days;
  while (left > 0) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0) left--;
  }
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short' });
}

export const OUR_WORK = [
  { img: photo('DQrJbURidEP_01'), title: 'Wedding invitation cards', note: 'Design & print' },
  { img: photo('DdO-jsHymsp_01'), title: 'Meghalaya MUN 2026', note: 'Printing partners' },
  { img: photo('DUfLLJik84Z_01'), title: 'Welcome boards', note: 'Signage & florals' },
  { img: photo('DXJqCPyielC_01'), title: 'SIFF 2026 set', note: 'Events & backdrops' },
  { img: photo('DYrqoZohmW__01'), title: 'Birthday signage', note: 'Event signage' },
  { img: photo('DW8gEneCbJb_01'), title: 'Shillong Lajong kit board', note: 'Design' },
  { img: photo('DYT5IDIBBAV_01'), title: 'Portrait booth', note: 'Events' },
  { img: photo('DXoaqLID9nP_01'), title: 'Door to Love poster', note: 'Design' },
];

/** Products shown under each home tab, in display order (8 each, so the grid fills two rows). */
export const TAB_MEMBERS: Record<string, string[]> = {
  best: ['round-stickers', 'wedding-invitations', 'event-id-cards', 'business-cards', 'sticker-sheets', 'product-labels', 'posters', 'paper-bags'],
  weddings: ['wedding-invitations', 'welcome-boards', 'thank-you-cards', 'round-stickers', 'event-backdrops', 'paper-bags', 'sticker-sheets', 'hang-tags'],
  events: ['event-id-cards', 'event-handbooks', 'pin-badges', 'event-backdrops', 'posters', 'rollup-standees', 'welcome-boards', 'sticker-sheets'],
  brands: ['round-stickers', 'die-cut-stickers', 'product-labels', 'business-cards', 'paper-bags', 'mailer-boxes', 'hang-tags', 'letterheads'],
};
PRODUCTS.forEach((p) => {
  p.tabs = Object.keys(TAB_MEMBERS).filter((t) => TAB_MEMBERS[t].includes(p.id));
});

const SINGULAR: Record<string, string> = { pcs: 'piece', sheets: 'sheet', sets: 'set', boards: 'board', copies: 'copy', backdrops: 'backdrop', standees: 'standee', bags: 'bag', boxes: 'box' };
const PLURAL: Record<string, string> = { pcs: 'pieces' };
/** "1 piece", "25 pieces", "1 backdrop", "50 sets" */
export const units = (n: number, unit: string) => `${n.toLocaleString('en-IN')} ${n === 1 ? SINGULAR[unit] ?? unit : PLURAL[unit] ?? unit}`;
export const perUnit = (unit: string) => SINGULAR[unit] ?? unit;

/** Extra working days for big runs. */
export const extraDays = (qty: number) => (qty >= 5000 ? 2 : qty >= 1000 ? 1 : 0);

/** A photo of real work (not a render). */
export const isPhoto = (src: string) => src.includes('/photos/');
