import { useEffect, useRef, useState } from 'react';
import { CATEGORIES, CONTACT, PRODUCTS, byId, inr, priceFor, readyBy, wa, units, extraDays, isPhoto, type CategoryId } from '../data/catalog';
import { href, readConfig } from '../lib/router';
import { useCart } from '../lib/cart';
import { gsap, useGSAP, motionOff, reveal, getLenis, isTouch } from '../lib/motion';
import { ProductCard, SampleNote, Words } from '../components/Bits';
import Icon from '../components/Icon';

function PageHead({ eyebrow, title, blurb, em = [], image }: { eyebrow: string; title: string; blurb?: string; em?: string[]; image?: string }) {
  const art = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (!art.current || motionOff()) return;
    gsap.fromTo(art.current, { y: 60, rotate: -8, autoAlpha: 0 }, { y: 0, rotate: 0, autoAlpha: 1, duration: 1.3, ease: 'expo.out', delay: 0.2 });
    gsap.to(art.current, { y: -14, rotate: 2, duration: 3.4, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 1.4 });
  }, [image]);
  return (
    <section className="relative overflow-hidden border-b border-line bg-tile text-ink">
      {image && <img ref={art} src={image} alt="" aria-hidden="true" className="pointer-events-none absolute bottom-[-14%] right-[4%] hidden w-[min(30vw,380px)] drop-shadow-[0_30px_40px_rgba(35,28,38,0.25)] md:block" />}
      <div className="shop relative py-12 sm:py-16">
        <p data-rise className="label text-clay">{eyebrow}</p>
        <Words as="h1" text={title} className="mt-2 max-w-[20ch] text-[clamp(2rem,4.6vw,3.4rem)] font-extrabold leading-[1.04] tracking-[-0.03em]" em={em} />
        {blurb && <p data-rise className="mt-3 max-w-xl text-ink/70">{blurb}</p>}
      </div>
    </section>
  );
}

export function Category({ id, query = {} }: { id: string; query?: Record<string, string> }) {
  const root = useRef<HTMLDivElement>(null);
  const cat = CATEGORIES.find((c) => c.id === (id as CategoryId)) ?? CATEGORIES[0];
  const [group, setGroup] = useState(query.g && cat.groups.includes(query.g) ? query.g : 'All');
  const headArt = PRODUCTS.find((p) => p.category === cat.id && !isPhoto(p.images[0]))?.images[0];
  const items = PRODUCTS.filter((p) => p.category === cat.id && (group === 'All' || p.group === group));
  useGSAP(() => reveal(root.current), { scope: root, dependencies: [id] });
  useEffect(() => {
    if (!root.current || motionOff()) return;
    gsap.fromTo(root.current.querySelectorAll('[data-card]'), { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6, stagger: 0.05, ease: 'power3.out' });
  }, [group, id]);
  return (
    <div ref={root} key={id}>
      <PageHead eyebrow={`Shop · ${cat.name}`} title={cat.name} image={headArt} blurb={`${cat.blurb} Low minimums, free proof before print, pickup in Mawlai or courier.`} />
      <div className="shop py-8">
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-2">
          {['All', ...cat.groups].map((g) => (
            <button key={g} type="button" className="chip shrink-0" aria-pressed={group === g} onClick={() => setGroup(g)}>{g}</button>
          ))}
          <span className="mx-2 w-px shrink-0 bg-line" />
          {CATEGORIES.filter((c) => c.id !== cat.id).map((c) => (
            <a key={c.id} href={href(`category/${c.id}`)} className="chip shrink-0 text-ink/60">{c.name}</a>
          ))}
        </div>
        <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
          {items.map((p) => <div key={p.id} data-card><ProductCard p={p} /></div>)}
        </div>
        <SampleNote className="mt-8" />
      </div>
    </div>
  );
}

export function Bulk() {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(() => reveal(root.current), { scope: root });
  const items = PRODUCTS.filter((p) => p.bulk);
  return (
    <div ref={root}>
      <PageHead eyebrow="Bulk / B2B" title="Bulk printing for schools, events and businesses." em={['Bulk']} image={`${import.meta.env.BASE_URL}img/products/hero_idcard.webp`} blurb="Wholesale pricing on IDs, handbooks, business cards, labels, letterheads and packaging. GST invoice on every order." />
      <div className="shop py-10">
        <div className="grid gap-3 md:grid-cols-3" data-stagger>
          {[['Schools & colleges', 'ID cards, handbooks, certificates and stationery for the whole year.'], ['Conferences & MUNs', 'Delegate passes, booklets and badges, with last-minute changes handled.'], ['Brands & shops', 'Labels, bags, boxes and business cards at volume prices.']].map(([t, d]) => (
            <div key={t} className="rounded-2xl border border-line bg-white p-5">
              <p className="text-lg font-extrabold">{t}</p>
              <p className="mt-1 text-ink/65">{d}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4" data-stagger>
          {items.map((p) => <ProductCard key={p.id} p={p} badge="Bulk" />)}
        </div>
        <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-3xl bg-tile p-6 sm:flex-row sm:items-center">
          <p className="max-w-xl"><strong>Need 1,000+ pieces or a whole event kit?</strong> Send us the list and we'll quote within one working day.</p>
          <a href={wa('Hi The Roots, I need a bulk quote.')} target="_blank" rel="noreferrer" className="btn btn-plum"><Icon name="whatsapp" size={18} /> Request a bulk quote</a>
        </div>
        <SampleNote className="mt-6" />
      </div>
    </div>
  );
}

export function Upload({ id, query = {} }: { id: string; query?: Record<string, string> }) {
  const p = byId(id) ?? PRODUCTS[0];
  const cfg = readConfig(query, p.quantities.length - 1);
  const si = Math.min(cfg.s, p.sizes.length - 1);
  const mi = Math.min(cfg.m, p.materials.length - 1);
  const fi = p.finishes ? Math.min(cfg.f, p.finishes.length - 1) : 0;
  const cart = useCart();
  const root = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const [file, setFile] = useState<{ name: string; size: number; url?: string } | null>(null);
  const [progress, setProgress] = useState(0);
  const [job, setJob] = useState('');
  const [over, setOver] = useState(false);
  const [err, setErr] = useState('');
  const qty = p.quantities[cfg.q];
  const price = priceFor(p, qty, si, mi, fi);
  const summary = `${p.sizes[si].label} · ${p.materials[mi].label}${p.finishes ? ' · ' + p.finishes[fi].label : ''} · ${units(qty, p.unit)}`;
  useGSAP(() => reveal(root.current), { scope: root });

  const take = (f?: File | null) => {
    if (!f) return;
    if (!/\.(pdf|png|jpe?g|ai|psd|cdr)$/i.test(f.name)) return setErr('Please choose a PDF, PNG, JPG, AI, PSD or CDR file.');
    setErr('');
    const url = f.type.startsWith('image/') ? URL.createObjectURL(f) : undefined;
    setFile({ name: f.name, size: f.size, url });
    if (!job) setJob(f.name.replace(/\.[^.]+$/, ''));
    // the file stays on this device in the demo; the bar shows how an upload would feel
    const o = { v: 0 };
    gsap.to(o, { v: 100, duration: motionOff() ? 0.01 : 1.6, ease: 'power2.inOut', onUpdate: () => setProgress(Math.round(o.v)) });
  };

  const add = () => {
    if (!file) return setErr('Add your design file first.');
    const existing = query.item && cart.items.find((i) => i.key === query.item);
    if (existing) {
      // artwork for a job already in the cart: attach it rather than adding a second job
      cart.update(existing.key, { file: file.name, image: file.url ?? existing.image });
      return;
    }
    cart.add({ productId: p.id, name: p.name, image: file.url ?? p.images[0], summary, qty, total: price.total, file: file.name, config: `s=${si}&m=${mi}&f=${fi}&q=${cfg.q}` }, preview.current?.querySelector('img') ?? null);
  };

  return (
    <div ref={root}>
      <div className="shop pt-5">
        <a href={href(`product/${p.id}`)} className="inline-flex min-h-10 items-center gap-1 text-[14px] font-semibold text-plum2 hover:text-clay"><Icon name="chevron" size={16} className="rotate-180" /> Back to {p.name}</a>
      </div>
      <section className="shop grid grid-cols-1 gap-8 py-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] [&>*]:min-w-0">
        <div>
          <Words as="h1" text="Upload your design" className="text-[clamp(1.8rem,3.6vw,2.6rem)] font-extrabold tracking-[-0.03em]" em={['design']} />
          <p data-rise className="mt-2 text-ink/65">We check every file and send you a proof before printing. Not sure about your file? Upload it anyway.</p>
          <label
            data-rise
            htmlFor="file"
            onDragOver={(e) => { e.preventDefault(); setOver(true); }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files?.[0]); }}
            className={`mt-6 grid cursor-pointer place-items-center gap-3 rounded-3xl border-2 border-dashed px-6 py-14 text-center transition-colors ${over ? 'border-clay bg-oat/60' : 'border-ink/20 bg-white hover:border-plum2'}`}
          >
            <span className={`grid h-16 w-16 place-items-center rounded-2xl bg-plum text-oat transition-transform ${over ? 'scale-110' : ''}`}><Icon name="upload" size={30} /></span>
            <span className="text-lg font-bold">Drag your file here, or <span className="text-clay underline">choose a file</span></span>
            <span className="text-[13px] text-ink/55">PDF, PNG, JPG, AI, PSD or CDR · up to 200 MB</span>
            <input id="file" type="file" className="sr-only" accept=".pdf,.png,.jpg,.jpeg,.ai,.psd,.cdr" onChange={(e) => take(e.target.files?.[0])} />
          </label>
          {err && <p className="mt-3 text-[14px] font-semibold text-clay2" role="alert">{err}</p>}
          {file && (
            <div ref={preview} className="mt-4 flex items-center gap-4 rounded-2xl border border-line bg-white p-4">
              {file.url ? <img src={file.url} alt="" className="h-16 w-16 rounded-xl object-cover" /> : <span className="grid h-16 w-16 place-items-center rounded-xl bg-tile text-plum2"><Icon name="file" size={28} /></span>}
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{file.name}</p>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-tile"><div className="h-full rounded-full bg-moss transition-[width]" style={{ width: `${progress}%` }} /></div>
                <p className="mt-1 text-[12px] text-ink/55">{progress < 100 ? `Uploading… ${progress}%` : `Ready · ${(file.size / 1024 / 1024).toFixed(1)} MB · we'll check it before printing`}</p>
              </div>
            </div>
          )}
          <label className="mt-5 grid gap-1.5 text-[14px] font-bold">
            Job name
            <input id="job" value={job} onChange={(e) => setJob(e.target.value)} placeholder="e.g. Café logo stickers" className="min-h-12 rounded-xl border border-line bg-white px-4 text-base font-normal outline-none focus:border-plum2" />
          </label>
          <p className="mt-3 text-[12px] text-ink/50">Demo: your file stays on this device and is not uploaded anywhere.</p>
        </div>
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-3xl border border-line bg-white p-5">
            <div className="flex gap-3">
              <img src={p.images[0]} alt="" className="h-20 w-20 rounded-xl bg-tile object-contain" />
              <div>
                <p className="font-bold">{p.name}</p>
                <p className="text-[13px] text-ink/55">{summary}</p>
                <a href={href(`product/${p.id}?${new URLSearchParams(query).toString()}`)} className="text-[13px] font-semibold text-plum2 underline">Change options</a>
              </div>
            </div>
            <div className="mt-4 flex justify-between border-t border-line pt-4"><span className="text-ink/60">Total (GST incl.)*</span><span className="text-xl font-extrabold">{inr(price.total, 2)}</span></div>
            <p className="mt-1 text-right text-[12.5px] text-ink/55">Ready by {readyBy(p.days + extraDays(qty))}</p>
            <button type="button" onClick={add} className="btn btn-clay mt-4 w-full"><Icon name="cart" size={18} /> Add to cart</button>
            <SampleNote className="mt-3" />
          </div>
        </aside>
      </section>
    </div>
  );
}

export function Checkout() {
  const cart = useCart();
  const root = useRef<HTMLDivElement>(null);
  const [pickup, setPickup] = useState(true);
  const [pay, setPay] = useState<'upi' | 'card'>('upi');
  const [placed, setPlaced] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState({ name: '', email: '', phone: '', address: '', pin: '' });
  useGSAP(() => reveal(root.current), { scope: root, dependencies: [placed] });
  const shipping = pickup ? 0 : 120;
  const total = cart.total + (cart.items.length ? shipping : 0);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!form.name.trim()) er.name = 'Enter your name.';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) er.email = 'Enter a valid email.';
    if (!/^\d{10}$/.test(form.phone.replace(/\D/g, '').slice(-10))) er.phone = 'Enter a 10-digit mobile number.';
    if (!pickup && !form.address.trim()) er.address = 'Enter your delivery address.';
    if (!pickup && !/^\d{6}$/.test(form.pin)) er.pin = 'Enter a 6-digit PIN code.';
    setErrors(er);
    const first = Object.keys(er)[0];
    if (first) {
      // take the shopper to the first problem, on phones the errors are otherwise off screen
      requestAnimationFrame(() => {
        const el = document.getElementById(`co-${first}`);
        if (!el) return;
        const l = getLenis();
        const y = el.getBoundingClientRect().top + window.scrollY - 140;
        el.focus({ preventScroll: true });
        if (l && !isTouch()) l.scrollTo(y, { duration: 0.8 });
        else el.scrollIntoView({ behavior: motionOff() ? 'auto' : 'smooth', block: 'center' });
      });
      return;
    }
    const no = 'RT' + String(Date.now()).slice(-6);
    try {
      localStorage.setItem('roots-store-last-order', JSON.stringify({ no, email: form.email, pickup, at: Date.now() }));
    } catch {
      // demo only
    }
    setPlaced(no);
    cart.clear();
  };

  const field = (k: keyof typeof form, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="grid gap-1.5 text-[14px] font-bold">
      {label}
      <input id={`co-${k}`} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} className={`min-h-12 rounded-xl border bg-white px-4 text-base font-normal outline-none focus:border-plum2 ${errors[k] ? 'border-clay2' : 'border-line'}`} aria-invalid={!!errors[k]} aria-describedby={errors[k] ? `co-${k}-err` : undefined} {...props} />
      {errors[k] && <span id={`co-${k}-err`} role="alert" className="text-[13px] font-semibold text-clay2">{errors[k]}</span>}
    </label>
  );

  if (placed) {
    return (
      <div ref={root} className="shop grid place-items-center py-20 text-center">
        <span data-rise className="grid h-20 w-20 place-items-center rounded-full bg-moss text-white"><Icon name="check" size={40} /></span>
        <Words as="h1" text="Order placed. Thank you!" className="mt-6 text-[clamp(2rem,4vw,3rem)] font-extrabold tracking-[-0.03em]" em={['Thank', 'you!']} />
        <p data-rise className="mt-3 max-w-md text-ink/65">Your order number is <strong className="text-ink">{placed}</strong>. We'll email and WhatsApp your proof soon. Nothing prints until you approve it.</p>
        <p data-rise className="mt-2 text-[13px] text-ink/50">Demo order: no payment was taken.</p>
        <div data-rise className="mt-6 flex flex-wrap justify-center gap-3">
          <a href={href(`track/${placed}`)} className="btn btn-plum">Track this order</a>
          <a href={href('')} className="btn btn-line">Keep shopping</a>
        </div>
      </div>
    );
  }

  return (
    <div ref={root}>
      <section className="shop py-8">
        <Words as="h1" text="Checkout" className="text-[clamp(1.8rem,3.6vw,2.6rem)] font-extrabold tracking-[-0.03em]" />
        {cart.items.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-line bg-white p-10 text-center">
            <p className="font-bold">Your cart is empty.</p>
            <a href={href('')} className="btn btn-plum mt-4">Browse products</a>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] [&>*]:min-w-0">
            <div className="grid gap-6">
              <fieldset data-rise className="grid gap-4 rounded-3xl border border-line bg-white p-5 sm:p-6">
                <legend className="px-1 text-lg font-extrabold">Your details</legend>
                {field('name', 'Full name', { autoComplete: 'name' })}
                <div className="grid gap-4 sm:grid-cols-2">
                  {field('email', 'Email (for your proof and invoice)', { type: 'email', autoComplete: 'email' })}
                  {field('phone', 'WhatsApp number', { inputMode: 'tel', autoComplete: 'tel' })}
                </div>
              </fieldset>
              <fieldset data-rise className="grid gap-3 rounded-3xl border border-line bg-white p-5 sm:p-6">
                <legend className="px-1 text-lg font-extrabold">Delivery</legend>
                {[[true, 'Pickup from our studio', `Free · ${CONTACT.address}`], [false, 'Courier to my address', '₹120 sample flat rate · Meghalaya, the North-East and India']].map(([v, t, d]) => (
                  <button key={String(v)} type="button" aria-pressed={pickup === v} onClick={() => setPickup(v as boolean)} className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition-all ${pickup === v ? 'border-plum bg-oat/50' : 'border-line'}`}>
                    <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 ${pickup === v ? 'border-plum' : 'border-ink/30'}`}>{pickup === v && <span className="h-2.5 w-2.5 rounded-full bg-plum" />}</span>
                    <span><span className="block font-bold">{t as string}</span><span className="text-[13px] text-ink/60">{d as string}</span></span>
                  </button>
                ))}
                {!pickup && (
                  <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
                    {field('address', 'Address', { autoComplete: 'street-address' })}
                    {field('pin', 'PIN code', { inputMode: 'numeric', maxLength: 6 })}
                  </div>
                )}
              </fieldset>
              <fieldset data-rise className="grid gap-3 rounded-3xl border border-line bg-white p-5 sm:p-6">
                <legend className="px-1 text-lg font-extrabold">Payment</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {[['upi', 'UPI', 'GPay, PhonePe, Paytm'], ['card', 'Cards & net banking', 'Visa, Mastercard, RuPay']].map(([v, t, d]) => (
                    <button key={v} type="button" aria-pressed={pay === v} onClick={() => setPay(v as 'upi' | 'card')} className={`rounded-2xl border p-4 text-left transition-all ${pay === v ? 'border-plum bg-oat/50' : 'border-line'}`}>
                      <span className="block font-bold">{t}</span><span className="text-[13px] text-ink/60">{d}</span>
                    </button>
                  ))}
                </div>
                <p className="text-[12.5px] text-ink/55">Secure payments by Razorpay on the live store. In this demo no payment is taken.</p>
              </fieldset>
            </div>
            <aside className="lg:sticky lg:top-24 lg:self-start">
              <div className="rounded-3xl border border-line bg-white p-5">
                <p className="text-lg font-extrabold">Order summary</p>
                <ul className="mt-3 grid gap-3">
                  {cart.items.map((i) => (
                    <li key={i.key} className="flex gap-3">
                      <img src={i.image} alt="" className="h-14 w-14 rounded-lg bg-tile object-contain" />
                      <span className="min-w-0 flex-1 text-[13px]"><span className="block font-bold">{i.name}</span><span className="text-ink/55">{i.summary}</span><span className={`block ${i.file ? 'text-moss' : 'text-clay2'}`}>{i.file ? `Artwork: ${i.file}` : 'Artwork: we will contact you for it, or design it with you'}</span></span>
                      <span className="text-[14px] font-bold">{inr(i.total, 2)}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 grid gap-1 border-t border-line pt-4 text-[14px]">
                  <div className="flex justify-between"><span className="text-ink/60">Items (GST incl.)</span><span>{inr(cart.total, 2)}</span></div>
                  <div className="flex justify-between"><span className="text-ink/60">Delivery</span><span>{pickup ? 'Free pickup' : inr(shipping)}</span></div>
                  <div className="mt-2 flex justify-between text-lg font-extrabold"><span>Total</span><span>{inr(total, 2)}</span></div>
                </div>
                <button type="submit" className="btn btn-clay mt-4 w-full">Place order · {inr(total, 2)}</button>
                <SampleNote className="mt-3" />
              </div>
            </aside>
          </form>
        )}
      </section>
    </div>
  );
}

const STAGES = [
  { t: 'Order placed', d: 'We have your order and files.' },
  { t: 'Proof sent', d: 'Check your email or WhatsApp.' },
  { t: 'Proof approved', d: 'Thanks! Your job is queued.' },
  { t: 'Printing', d: 'On the press in Shillong.' },
  { t: 'Ready / dispatched', d: 'Pick up in Mawlai, or it is with the courier.' },
  { t: 'Delivered', d: 'Enjoy, and tag @therootsshillong!' },
];

export function Track({ id }: { id?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const [no, setNo] = useState(id ?? '');
  const [shown, setShown] = useState<{ no: string; stage: number } | null>(null);
  const [err, setErr] = useState('');
  useGSAP(() => reveal(root.current), { scope: root });

  const look = (e?: React.FormEvent) => {
    e?.preventDefault();
    const v = no.trim().toUpperCase();
    if (!/^RT\d{4,}$/.test(v)) return setErr('Order numbers look like RT123456. Try the sample: RT241207');
    setErr('');
    // demo: a stage that moves on with the order's age
    let stage = 3;
    try {
      const last = JSON.parse(localStorage.getItem('roots-store-last-order') || 'null');
      if (last?.no === v) stage = Math.min(5, 1 + Math.floor((Date.now() - last.at) / 60000));
    } catch {
      // fine
    }
    setShown({ no: v, stage });
  };
  useEffect(() => {
    if (id) look();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // the timeline draws itself up to the current stage
  useEffect(() => {
    if (!shown || !root.current) return;
    const bar = root.current.querySelector<HTMLElement>('[data-progress]');
    const dots = root.current.querySelectorAll('[data-dot]');
    const pct = (shown.stage / (STAGES.length - 1)) * 100;
    if (motionOff()) {
      if (bar) bar.style.height = pct + '%';
      return;
    }
    gsap.fromTo(bar, { height: '0%' }, { height: pct + '%', duration: 1.6, ease: 'power2.inOut' });
    gsap.fromTo(dots, { scale: 0.4, autoAlpha: 0.4 }, { scale: 1, autoAlpha: 1, duration: 0.4, stagger: 0.22, ease: 'back.out(2)' });
  }, [shown]);

  return (
    <div ref={root}>
      <PageHead eyebrow="Order status" title="Track your order" em={['order']} blurb="Enter your order number from your confirmation email." />
      <section className="shop grid grid-cols-1 gap-10 py-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] [&>*]:min-w-0">
        <form onSubmit={look} className="grid content-start gap-3" noValidate>
          <label className="grid gap-1.5 text-[14px] font-bold">
            Order number
            <input id="track-no" value={no} onChange={(e) => setNo(e.target.value)} placeholder="RT241207" className="min-h-12 rounded-xl border border-line bg-white px-4 text-base font-normal uppercase outline-none focus:border-plum2" />
          </label>
          {err && <p className="text-[13px] font-semibold text-clay2" role="alert">{err}</p>}
          <button type="submit" className="btn btn-plum">Track order</button>
          <p className="text-[12.5px] text-ink/50">Demo tracking. Try RT241207.</p>
        </form>
        {shown ? (
          <div className="rounded-3xl border border-line bg-white p-6">
            <p className="label text-clay">Order {shown.no}</p>
            <p className="mt-1 text-xl font-extrabold">{STAGES[shown.stage].t}</p>
            <ol className="relative mt-6 grid gap-6 pl-10">
              <span className="absolute bottom-3 left-[15px] top-3 w-[3px] rounded-full bg-tile" aria-hidden="true">
                <span data-progress className="absolute left-0 top-0 w-full rounded-full bg-moss" />
              </span>
              {STAGES.map((s, i) => (
                <li key={s.t} className="relative">
                  <span data-dot className={`absolute -left-10 top-0 grid h-8 w-8 place-items-center rounded-full border-2 ${i <= shown.stage ? 'border-moss bg-moss text-white' : 'border-line bg-white text-ink/30'}`}>
                    {i < shown.stage ? <Icon name="check" size={16} stroke={3} /> : i === shown.stage ? <span className="live-dot h-2.5 w-2.5 rounded-full bg-white" /> : <span className="h-2 w-2 rounded-full bg-ink/20" />}
                  </span>
                  <p className={`font-bold ${i <= shown.stage ? '' : 'text-ink/40'}`}>{s.t}</p>
                  <p className={`text-[13px] ${i <= shown.stage ? 'text-ink/60' : 'text-ink/30'}`}>{s.d}</p>
                </li>
              ))}
            </ol>
          </div>
        ) : (
          <div className="grid place-items-center rounded-3xl border border-dashed border-ink/20 p-10 text-center text-ink/50">
            <Icon name="truck" size={40} />
            <p className="mt-3">Your order's progress will show here.</p>
          </div>
        )}
      </section>
    </div>
  );
}
