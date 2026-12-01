import { useEffect, useMemo, useRef, useState } from 'react';
import { CATEGORIES, PRODUCTS, byId, inr, priceFor, readyBy, wa, units, perUnit, extraDays, isPhoto, fromPrice, type Product as P } from '../data/catalog';
import { href, readConfig } from '../lib/router';
import { useCart } from '../lib/cart';
import { gsap, useGSAP, motionOff, reveal, rollNumber } from '../lib/motion';
import { ProductCard, SampleNote, Words } from '../components/Bits';
import { StartModal } from '../components/Overlays';
import Icon from '../components/Icon';

const BENEFITS = [
  { icon: 'shield', t: 'Free proof before print', d: 'We send a digital proof and only print once you approve it. Fixes to the proof are free.' },
  { icon: 'refresh', t: 'Lower prices in bulk', d: 'The price per piece drops as quantity goes up. GST invoice on every order.' },
  { icon: 'truck', t: 'Pickup or courier', d: 'Collect from our Mawlai studio, or we courier across the North-East and India.' },
];

export default function Product({ id, query = {} }: { id: string; query?: Record<string, string> }) {
  const p = byId(id) as P;
  const init = readConfig(query, p.quantities.length - 1);
  const cart = useCart();
  const root = useRef<HTMLDivElement>(null);
  const totalEl = useRef<HTMLSpanElement>(null);
  const barTotal = useRef<HTMLSpanElement>(null);
  const mainImg = useRef<HTMLImageElement>(null);
  const config = useRef<HTMLDivElement>(null);
  const [img, setImg] = useState(0);
  const [size, setSize] = useState(Math.min(init.s, p.sizes.length - 1));
  const [mat, setMat] = useState(Math.min(init.m, p.materials.length - 1));
  const [fin, setFin] = useState(p.finishes ? Math.min(init.f, p.finishes.length - 1) : 0);
  const [qi, setQi] = useState(init.q);
  const ctaRow = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState(0);
  const [start, setStart] = useState(false);
  const [bar, setBar] = useState(false);
  const qty = p.quantities[qi];
  const price = useMemo(() => priceFor(p, qty, size, mat, fin), [p, qty, size, mat, fin]);
  const prev = useRef(price.total);

  // the sticky bar shows whenever the configurator's buttons are off screen (also before them on phones)
  useEffect(() => {
    const el = ctaRow.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setBar(!e.isIntersecting), { rootMargin: '-70px 0px 0px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [id]);

  // the total rolls to its new value instead of jumping
  useEffect(() => {
    rollNumber(totalEl.current, prev.current, price.total, (n) => inr(n, 2));
    rollNumber(barTotal.current, prev.current, price.total, (n) => inr(n, 2));
    prev.current = price.total;
  }, [price.total]);

  // gallery crossfade
  useEffect(() => {
    if (!mainImg.current || motionOff()) return;
    gsap.fromTo(mainImg.current, { autoAlpha: 0, scale: 1.06 }, { autoAlpha: 1, scale: 1, duration: 0.6, ease: 'power3.out' });
  }, [img]);

  useGSAP(
    () => {
      reveal(root.current);
      if (!motionOff()) {
        const q = gsap.utils.selector(root);
        gsap.from(q('[data-in]'), { y: 26, autoAlpha: 0, duration: 0.8, ease: 'power3.out', stagger: 0.05, delay: 0.1 });
        gsap.from(q('[data-gal]'), { clipPath: 'inset(0% 0% 100% 0% round 18px)', duration: 1.1, ease: 'expo.inOut' });
      }
    },
    { scope: root, dependencies: [id] },
  );

  const summary = `${p.sizes[size].label} · ${p.materials[mat].label}${p.finishes ? ' · ' + p.finishes[fin].label : ''} · ${units(qty, p.unit)}`;
  const ready = readyBy(p.days + extraDays(qty));
  const addToCart = () => cart.add({ productId: p.id, name: p.name, image: p.images[0], summary, qty, total: price.total, config: `s=${size}&m=${mat}&f=${fin}&q=${qi}` }, mainImg.current);
  const cat = CATEGORIES.find((c) => c.id === p.category)!;
  const related = PRODUCTS.filter((x) => x.category === p.category && x.id !== p.id).concat(PRODUCTS.filter((x) => x.tabs?.includes('best') && x.id !== p.id)).filter((x, i, a) => a.indexOf(x) === i).slice(0, 4);
  const tabs = ['How to order', 'Description', 'FAQs', 'Details'];

  return (
    <div ref={root} key={id}>
      <div className="shop pt-5">
        <nav className="flex flex-wrap items-center gap-1 text-[13px] text-ink/55" aria-label="Breadcrumb">
          <a href={href('')} className="hover:text-clay">Home</a><Icon name="chevron" size={14} />
          <a href={href(`category/${cat.id}`)} className="hover:text-clay">{cat.name}</a><Icon name="chevron" size={14} />
          <span className="text-ink">{p.name}</span>
        </nav>
      </div>

      <section className="shop grid grid-cols-1 gap-8 pb-12 pt-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-12 [&>*]:min-w-0">
        {/* gallery */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div data-gal className="card-tile group aspect-square">
            <img ref={mainImg} src={p.images[img]} alt={p.name} className={`h-full w-full transition-transform duration-700 group-hover:scale-[1.04] ${p.images[img].includes('/photos/') ? 'object-cover' : 'object-contain p-4'}`} />
            {p.realWork && isPhoto(p.images[img]) && <span className="label absolute bottom-4 left-4 right-4 w-fit rounded-full bg-white/95 px-3 py-1.5 text-[10px] text-plum">{p.realWork}</span>}
          </div>
          {p.images.length > 1 && (
            <div className="mt-3 flex gap-2">
              {p.images.map((src, i) => (
                <button key={src} type="button" onClick={() => setImg(i)} aria-label={`Image ${i + 1}`} aria-pressed={img === i} className={`h-20 w-20 overflow-hidden rounded-xl border-2 bg-tile transition-all ${img === i ? 'border-plum' : 'border-transparent opacity-70 hover:opacity-100'}`}>
                  <img src={src} alt="" className={`h-full w-full ${src.includes('/photos/') ? 'object-cover' : 'object-contain'}`} />
                </button>
              ))}
            </div>
          )}
          <p className="mt-4 rounded-xl bg-plum px-4 py-3 text-center text-[14px] font-bold text-oat">Need a custom size? <a className="underline decoration-clay underline-offset-4" href={wa(`Hi The Roots, I need a custom size for ${p.name}.`)} target="_blank" rel="noreferrer">Ask us on WhatsApp</a>.</p>
        </div>

        {/* configurator */}
        <div>
          <h1 data-in className="text-[clamp(1.8rem,3.4vw,2.6rem)] font-extrabold leading-[1.05] tracking-[-0.03em]">{p.name}</h1>
          <p data-in className="mt-2 text-ink/65">{p.tagline}</p>
          <p data-in className="mt-2 text-[15px]"><strong>{units(p.moq, p.unit)} from {inr(fromPrice(p))}*</strong> <span className="text-ink/55">· ready by {readyBy(p.days)}</span></p>
          <div data-in className="mt-3 flex flex-wrap gap-2">
            <span className="rounded-md bg-night px-2.5 py-1 text-[12px] font-bold text-oat">Min. {units(p.moq, p.unit)}</span>
            <span className="rounded-md bg-night px-2.5 py-1 text-[12px] font-bold text-oat">Ready in {p.days} working days</span>
            {p.bulk && <span className="rounded-md bg-moss px-2.5 py-1 text-[12px] font-bold text-white">Bulk pricing</span>}
          </div>

          <div ref={config} data-in className="mt-6 rounded-3xl border border-line bg-white p-5 shadow-[0_30px_60px_-40px_rgba(35,28,38,0.35)] sm:p-6">
            <fieldset>
              <legend className="mb-2 text-[14px] font-bold">Size</legend>
              <div className="flex flex-wrap gap-2">
                {p.sizes.map((s, i) => (
                  <button key={s.label} type="button" className="chip" aria-pressed={size === i} onClick={() => setSize(i)}>{s.label}</button>
                ))}
              </div>
            </fieldset>
            <fieldset className="mt-5">
              <legend className="mb-2 text-[14px] font-bold">Material</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {p.materials.map((m, i) => (
                  <button key={m.label} type="button" aria-pressed={mat === i} onClick={() => setMat(i)} className={`relative rounded-xl border p-3 text-left transition-all ${mat === i ? 'border-plum bg-oat/60 shadow-[0_10px_24px_-14px_rgba(61,41,69,0.8)]' : 'border-line hover:border-plum2/40'}`}>
                    {mat === i && <span className="absolute right-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-plum text-oat"><Icon name="check" size={13} stroke={3} /></span>}
                    <span className="block pr-5 text-[13.5px] font-bold leading-tight">{m.label}</span>
                    {m.note && <span className="text-[12px] text-ink/55">{m.note}</span>}
                  </button>
                ))}
              </div>
            </fieldset>
            {p.finishes && (
              <fieldset className="mt-5">
                <legend className="mb-2 text-[14px] font-bold">Finish</legend>
                <div className="flex flex-wrap gap-2">
                  {p.finishes.map((f, i) => (
                    <button key={f.label} type="button" className="chip" aria-pressed={fin === i} onClick={() => setFin(i)}>{f.label}</button>
                  ))}
                </div>
              </fieldset>
            )}
            <fieldset className="mt-5">
              <legend className="mb-2 text-[14px] font-bold">Quantity</legend>
              <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1" data-lenis-prevent>
                {p.quantities.map((q, i) => {
                  const u = priceFor(p, q, size, mat, fin).unit;
                  const save = i > 0 ? Math.round((1 - u / priceFor(p, p.quantities[0], size, mat, fin).unit) * 100) : 0;
                  return (
                    <button key={q} type="button" aria-pressed={qi === i} onClick={() => setQi(i)} className={`min-w-[92px] shrink-0 rounded-xl border px-3 py-2 text-left transition-all ${qi === i ? 'border-plum bg-plum text-oat' : 'border-line hover:border-plum2/40'}`}>
                      <span className="block text-[15px] font-extrabold">{q}</span>
                      <span className={`block text-[11.5px] ${qi === i ? 'text-oat/75' : 'text-ink/55'}`}>{inr(u, 2)}/{p.unit === 'pcs' ? 'pc' : perUnit(p.unit)}</span>
                      {save > 0 && <span className={`block text-[11px] font-bold ${qi === i ? 'text-[#f0b08f]' : 'text-moss'}`}>Save {save}%</span>}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="mt-6 flex items-end justify-between gap-4 border-t border-line pt-5">
              <div>
                <p className="text-[13px] text-ink/55">Total (GST incl.)*</p>
                <p className="text-[2rem] font-extrabold leading-none tracking-tight tabular-nums"><span ref={totalEl}>{inr(price.total, 2)}</span></p>
                <p className="mt-1 text-[12.5px] text-ink/55">{inr(price.unit, 2)} per {perUnit(p.unit)}</p>
              </div>
              <p className="flex items-center gap-1.5 text-right text-[12.5px] text-ink/65"><Icon name="truck" size={18} className="text-clay" />Ready by<br /><strong className="text-ink">{ready}</strong></p>
            </div>
            <div ref={ctaRow} className="mt-5 grid gap-2 sm:grid-cols-2">
              <button type="button" className="btn btn-clay" onClick={() => setStart(true)}>Get started <Icon name="arrow" size={18} /></button>
              <button type="button" className="btn btn-line" onClick={addToCart}><Icon name="cart" size={18} /> Add to cart</button>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[13px]">
              <a className="inline-flex min-h-10 items-center gap-1.5 font-semibold text-plum2 hover:text-clay" href={wa(`Hi The Roots, please send me a quote for ${p.name}: ${summary}. Sample total ${inr(price.total, 2)}.`)} target="_blank" rel="noreferrer">
                <Icon name="whatsapp" size={17} /> Get this quote on WhatsApp
              </a>
              <SampleNote />
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-3" data-stagger>
            {BENEFITS.map((b) => (
              <div key={b.t} className="rounded-2xl bg-tile p-4">
                <Icon name={b.icon} className="text-clay" />
                <p className="mt-2 text-[14px] font-bold">{b.t}</p>
                <p className="mt-1 text-[12.5px] text-ink/60">{b.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* tabs */}
      <section className="shop border-t border-line py-10">
        <div className="no-scrollbar flex gap-1 overflow-x-auto border-b border-line" role="tablist">
          {tabs.map((t, i) => (
            <button key={t} type="button" role="tab" aria-selected={tab === i} onClick={() => setTab(i)} className={`relative min-h-12 shrink-0 px-4 text-[14px] font-bold ${tab === i ? 'text-ink' : 'text-ink/50 hover:text-ink'}`}>
              {t}
              <span className={`absolute inset-x-3 -bottom-px h-[3px] rounded-full bg-clay transition-transform duration-300 ${tab === i ? 'scale-x-100' : 'scale-x-0'}`} />
            </button>
          ))}
        </div>
        <div className="max-w-3xl py-8">
          {tab === 0 && (
            <ol className="grid gap-4 sm:grid-cols-2">
              {['Choose size, material and quantity above.', 'Upload your design, or ask our team to design it.', 'Approve the free proof we send you.', 'Pick it up in Mawlai, or we courier it to you.'].map((s, i) => (
                <li key={s} className="flex gap-3 rounded-2xl border border-line bg-white p-4"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-plum text-[14px] font-bold text-oat">{i + 1}</span><span className="text-[14.5px]">{s}</span></li>
              ))}
            </ol>
          )}
          {tab === 1 && (
            <div className="grid gap-4">
              <p className="text-[16px] leading-relaxed">{p.description}</p>
              <p className="font-bold">Great for</p>
              <ul className="grid gap-2">{p.uses.map((u) => <li key={u} className="flex items-center gap-2"><Icon name="check" size={18} className="text-moss" />{u}</li>)}</ul>
            </div>
          )}
          {tab === 2 && (
            <div className="grid gap-2">
              {p.faqs.map(([q, a]) => (
                <details key={q} className="group rounded-2xl border border-line bg-white px-5 py-1">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 font-bold">{q}<Icon name="down" size={18} className="shrink-0 transition-transform group-open:rotate-180" /></summary>
                  <p className="pb-4 text-ink/70">{a}</p>
                </details>
              ))}
            </div>
          )}
          {tab === 3 && (
            <dl className="grid grid-cols-[140px_1fr] gap-y-3 text-[14.5px]">
              <dt className="text-ink/55">Minimum order</dt><dd>{p.moq} {p.unit}</dd>
              <dt className="text-ink/55">Ready in</dt><dd>{p.days} working days after you approve the proof</dd>
              <dt className="text-ink/55">Sizes</dt><dd>{p.sizes.map((s) => s.label).join(', ')}</dd>
              <dt className="text-ink/55">Materials</dt><dd>{p.materials.map((s) => s.label).join(', ')}</dd>
              <dt className="text-ink/55">Files</dt><dd>PDF, PNG or JPG, high resolution</dd>
              <dt className="text-ink/55">Delivery</dt><dd>Pickup in Mawlai, Shillong, or courier</dd>
            </dl>
          )}
        </div>
      </section>

      <section className="shop pb-10">
        <Words text="You may also like" className="text-[clamp(1.5rem,2.6vw,2rem)] font-extrabold tracking-[-0.02em]" />
        <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4" data-stagger>
          {related.map((r) => <ProductCard key={r.id} p={r} />)}
        </div>
      </section>

      {/* sticky price bar */}
      <div className={`fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white transition-transform duration-500 ${bar ? 'translate-y-0 shadow-[0_-20px_40px_-30px_rgba(0,0,0,0.4)]' : 'translate-y-[110%]'}`} style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }} aria-hidden={!bar}>
        <div className="shop flex items-center gap-4 py-3">
          <div className="hidden min-w-0 flex-1 sm:block">
            <p className="truncate text-[14px] font-bold">{p.name}</p>
            <p className="truncate text-[12.5px] text-ink/55">{summary} · ready by {ready}</p>
          </div>
          <div className="flex-1 sm:flex-none sm:text-right">
            <p className="text-[12px] text-ink/55">Total (GST incl.)*</p>
            <p className="text-xl font-extrabold tabular-nums"><span ref={barTotal}>{inr(price.total, 2)}</span></p>
          </div>
          <button type="button" className="btn btn-line px-3.5" tabIndex={bar ? 0 : -1} onClick={addToCart} aria-label="Add to cart"><Icon name="cart" size={18} /></button>
          <button type="button" className="btn btn-clay" tabIndex={bar ? 0 : -1} onClick={() => setStart(true)}>Get started</button>
        </div>
      </div>

      <StartModal open={start} onClose={() => setStart(false)} productId={p.id} productName={p.name} config={{ s: size, m: mat, f: fin, q: qi }} summary={summary} />
    </div>
  );
}
