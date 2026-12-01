import { useEffect, useRef, useState } from 'react';
import { CATEGORIES, OUR_WORK, PRODUCTS, TABS, productImg, photo, wa } from '../data/catalog';
import { href } from '../lib/router';
import { gsap, Flip, useGSAP, motionOff, isTouch, reveal, magnetic, ScrollTrigger, getLenis } from '../lib/motion';
import { RootsCanvas } from '../lib/roots';
import { ProductCard, SampleNote, Words } from '../components/Bits';
import Icon from '../components/Icon';

const TYPE = ['wedding invitations', 'round stickers', 'event ID cards', 'business cards', 'product labels', 'paper bags'];

// floating hero objects: render, size, position (desktop), pointer depth
const FLOATS = [
  { id: 'hero_sticker', cls: 'right-[6%] top-[10%] w-[20%]', d: 30 },
  { id: 'hero_card', cls: 'right-[24%] top-[44%] w-[22%]', d: 18 },
  { id: 'hero_idcard', cls: 'right-[2%] top-[48%] w-[15%]', d: 40 },
  { id: 'hero_badge', cls: 'right-[30%] top-[6%] w-[11%]', d: 24 },
  { id: 'hero_sheet', cls: 'right-[42%] top-[54%] w-[11%] hidden xl:block', d: 12 },
];

const TRUST = [
  { icon: 'file', t: 'GST invoice', d: 'on every order' },
  { icon: 'shield', t: 'Proof first', d: 'we print after you approve' },
  { icon: 'pin', t: 'Pickup in Mawlai', d: 'or courier anywhere' },
  { icon: 'refresh', t: 'Easy reorders', d: 'repeat a job in one tap' },
];

const STEPS = [
  { t: 'Choose', d: 'Pick a product, size, material and quantity. The price updates as you go.' },
  { t: 'Upload or design', d: 'Upload your file, or let our designers make it with you on WhatsApp.' },
  { t: 'Approve the proof', d: 'We send a digital proof. Nothing prints until you say yes.' },
  { t: 'Pick up or get it delivered', d: 'Collect from our Mawlai studio, or we courier it to you.' },
];

const OCCASIONS = [
  { t: 'Weddings', d: 'Invitations, welcome boards, thank-you cards', img: photo('DXJ1ydoCU4S_04'), link: 'category/weddings' },
  { t: 'Conferences & MUNs', d: 'IDs, handbooks, badges, backdrops', img: photo('DdO-jsHymsp_01'), link: 'category/events' },
  { t: 'Cafés & small brands', d: 'Stickers, labels, bags, boxes', img: productImg('labels'), link: 'category/packaging' },
  { t: 'Festivals & launches', d: 'Press walls, standees, posters', img: photo('DXJqCPyielC_03'), link: 'category/signage' },
];

export default function Home({ onSearch }: { onSearch: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState('best');
  const [typed, setTyped] = useState('');

  // typewriter in the search bar, cycling through real products
  useEffect(() => {
    if (motionOff()) {
      setTyped(TYPE[0]);
      return;
    }
    let i = 0;
    let n = 0;
    let dir = 1;
    const t = setInterval(() => {
      const word = TYPE[i];
      n += dir;
      if (n > word.length + 12) dir = -1;
      if (n <= 0) {
        dir = 1;
        i = (i + 1) % TYPE.length;
      }
      setTyped(word.slice(0, Math.max(0, Math.min(n, word.length))));
    }, 70);
    return () => clearInterval(t);
  }, []);

  // roots growing behind the hero
  useEffect(() => {
    if (!canvas.current || motionOff()) return;
    const rc = new RootsCanvas(canvas.current, isTouch() ? 1.25 : 1.5);
    rc.start();
    const g = { v: 0 };
    const grow = () => gsap.to(g, { v: 1, duration: 4, ease: 'power2.out', onUpdate: () => rc.setGrowth(g.v) });
    if (document.documentElement.classList.contains('is-loading')) window.addEventListener('roots:reveal', grow, { once: true });
    else grow();
    const move = (e: PointerEvent) => rc.setLean((e.clientX / innerWidth) * 2 - 1);
    window.addEventListener('pointermove', move, { passive: true });
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? rc.start() : rc.stop()));
    io.observe(canvas.current);
    return () => {
      io.disconnect();
      window.removeEventListener('pointermove', move);
      rc.destroy();
    };
  }, []);

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      reveal(root.current);
      const offMag = magnetic(root.current);
      if (motionOff()) return offMag;
      // hero intro once the loader hands over
      const floats = q('[data-float]');
      gsap.set(q('[data-hero-words] .w > span'), { yPercent: 110 });
      gsap.set(q('[data-hero-up]'), { y: 24, autoAlpha: 0 });
      gsap.set(floats, { y: 80, autoAlpha: 0, rotate: (i) => (i % 2 ? 12 : -12) });
      const intro = () =>
        gsap
          .timeline()
          .to(q('[data-hero-words] .w > span'), { yPercent: 0, duration: 1.1, ease: 'expo.out', stagger: 0.05 }, 0.1)
          .to(q('[data-hero-up]'), { y: 0, autoAlpha: 1, duration: 0.8, ease: 'power3.out', stagger: 0.08 }, 0.5)
          .to(floats, { y: 0, autoAlpha: 1, rotate: 0, duration: 1.4, ease: 'expo.out', stagger: 0.09 }, 0.3);
      if (document.documentElement.classList.contains('is-loading')) window.addEventListener('roots:reveal', intro, { once: true });
      else intro();

      // objects bob gently, lean with the pointer and drift apart as the hero scrolls away
      floats.forEach((f, i) => {
        gsap.to(f.querySelector('img'), { y: i % 2 ? 12 : -12, rotate: i % 2 ? 3 : -3, duration: 3 + i * 0.4, ease: 'sine.inOut', yoyo: true, repeat: -1 });
        gsap.to(f, { yPercent: -40 - i * 18, xPercent: i % 2 ? 20 : -10, ease: 'none', scrollTrigger: { trigger: q('[data-hero]')[0], start: 'top top', end: 'bottom top', scrub: true } });
      });
      gsap.to(q('[data-hero-copy]'), { yPercent: 18, autoAlpha: 0.2, ease: 'none', scrollTrigger: { trigger: q('[data-hero]')[0], start: 'top top', end: 'bottom top', scrub: true } });
      let offPtr = () => {};
      if (!isTouch()) {
        const movers = floats.map((f, i) => ({ x: gsap.quickTo(f.querySelector('.pp'), 'x', { duration: 1, ease: 'power3.out' }), y: gsap.quickTo(f.querySelector('.pp'), 'y', { duration: 1, ease: 'power3.out' }), d: FLOATS[i].d }));
        const mv = (e: PointerEvent) => movers.forEach((m) => {
          m.x((e.clientX / innerWidth - 0.5) * -m.d);
          m.y((e.clientY / innerHeight - 0.5) * -m.d);
        });
        window.addEventListener('pointermove', mv, { passive: true });
        offPtr = () => window.removeEventListener('pointermove', mv);
      }

      // "our work" reel drifts sideways with the scroll (rows stay swipeable on phones)
      const row = q('[data-reel] .reel-row')[0] as HTMLElement;
      const scroller = q('[data-reel]')[0] as HTMLElement;
      if (isTouch()) {
        ScrollTrigger.create({
          trigger: scroller, start: 'top bottom', end: 'bottom top',
          onUpdate: (s) => { if (!scroller.matches(':active')) scroller.scrollLeft = (scroller.scrollWidth - scroller.clientWidth) * s.progress; },
        });
      } else {
        gsap.fromTo(row, { x: 0 }, { x: () => -(row.scrollWidth - row.parentElement!.clientWidth + 32), ease: 'none', scrollTrigger: { trigger: scroller, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true } });
      }

      // steps: a root line draws down the process as you read it
      const line = q<SVGPathElement>('[data-step-line]')[0];
      if (line) {
        const len = line.getTotalLength();
        gsap.fromTo(line, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: q('[data-steps]')[0], start: 'top 75%', end: 'bottom 60%', scrub: true } });
        q('[data-step]').forEach((s) => gsap.fromTo(s.querySelector('[data-node]'), { scale: 0 }, { scale: 1, ease: 'back.out(3)', duration: 0.6, scrollTrigger: { trigger: s, start: 'top 70%', toggleActions: 'play none none reverse' } }));
      }

      // finishes marquee, faster with scroll velocity
      const mq = q('[data-marquee]')[0] as HTMLElement;
      let x = 0;
      const tick = () => {
        const v = Math.abs(getLenis()?.velocity ?? 0);
        x -= 0.6 + Math.min(v * 0.5, 12);
        const half = mq.scrollWidth / 2;
        if (x <= -half) x += half;
        gsap.set(mq, { x });
      };
      gsap.ticker.add(tick);
      return () => {
        offMag();
        offPtr();
        gsap.ticker.remove(tick);
      };
    },
    { scope: root },
  );

  // tab change: cards rearrange with Flip
  const pick = (id: string) => {
    if (id === tab) return;
    const cards = grid.current ? Array.from(grid.current.children) : [];
    const state = !motionOff() && cards.length ? Flip.getState(cards) : null;
    setTab(id);
    requestAnimationFrame(() => {
      if (!state || !grid.current) return;
      Flip.from(state, { duration: 0.6, ease: 'power3.inOut', absolute: true, onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.5, stagger: 0.05 }), onLeave: (els) => gsap.to(els, { autoAlpha: 0, duration: 0.25 }) });
    });
  };
  const shown = PRODUCTS.filter((p) => p.tabs?.includes(tab)).slice(0, 8);

  return (
    <div ref={root}>
      {/* HERO */}
      <section data-hero className="hero-grad relative overflow-hidden text-oat">
        <canvas ref={canvas} className="pointer-events-none absolute inset-0 h-full w-full opacity-70" aria-hidden="true" />
        {FLOATS.map((f) => (
          <div key={f.id} data-float className={`pointer-events-none absolute hidden md:block ${f.cls}`} aria-hidden="true">
            <div className="pp">
              <img src={productImg(f.id)} alt="" className="w-full drop-shadow-[0_30px_40px_rgba(0,0,0,0.35)]" />
            </div>
          </div>
        ))}
        <div data-hero-copy className="shop relative py-16 sm:py-20 md:py-24 lg:py-28">
          <div className="max-w-[620px] text-center md:text-left">
            <p data-hero-up className="label mb-4 text-oat/70">The Roots · Ki Thied Tynrai · Shillong</p>
            <h1 data-hero-words className="text-[clamp(2.3rem,5.6vw,4.4rem)] font-extrabold leading-[1.02] tracking-[-0.035em]" aria-label="Custom printing for brands & celebrations.">
              {'Custom printing for brands & celebrations.'.split(' ').map((w, i, a) => (
                <span key={i}>
                  <span className="w" aria-hidden="true">
                    <span className={w.startsWith('celebrations') ? 'font-display font-medium italic text-[#f0b08f]' : undefined}>{w}</span>
                  </span>
                  {i < a.length - 1 ? ' ' : ''}
                </span>
              ))}
            </h1>
            <p data-hero-up className="mt-5 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[15px] text-oat/90 md:justify-start">
              <span>📦 Low minimums</span><span>✅ Free proof before print</span><span>🚚 Pickup or courier</span>
            </p>
            <button data-hero-up type="button" onClick={onSearch} className="mt-7 flex min-h-14 w-full items-center gap-3 rounded-2xl bg-white px-5 text-left text-ink shadow-[0_20px_40px_-20px_rgba(0,0,0,0.5)] transition-transform hover:-translate-y-0.5 md:max-w-[520px]" aria-label="Search products">
              <span className="flex-1 truncate text-[16px] text-ink/50">
                Search <span className="caret text-ink">{typed}</span>
              </span>
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-clay text-white"><Icon name="search" size={20} /></span>
            </button>
            <div data-hero-up className="mt-5 flex flex-wrap justify-center gap-3 md:justify-start">
              <a href="#shop" data-magnetic className="btn btn-clay">Shop now <Icon name="arrow" size={18} /></a>
              <a href={wa('Hi The Roots, could I get a sample pack?')} target="_blank" rel="noreferrer" className="btn border border-oat/30 text-oat hover:text-ink">Get samples</a>
            </div>
          </div>
          {/* phones: a row of the floating objects under the copy */}
          <div className="mt-10 flex justify-center gap-3 md:hidden" aria-hidden="true">
            {['hero_sticker', 'hero_card', 'hero_idcard'].map((id) => (
              <img key={id} src={productImg(id)} alt="" className="w-[30%] drop-shadow-[0_20px_30px_rgba(0,0,0,0.35)]" />
            ))}
          </div>
        </div>
      </section>

      {/* TABS + GRID */}
      <section id="shop" className="scroll-mt-20">
        <div className="sticky top-[62px] z-30 border-b border-line bg-paper/95">
          <div className="shop no-scrollbar flex justify-start gap-1 overflow-x-auto py-2 sm:justify-center" role="tablist" aria-label="Product groups">
            {TABS.map((t) => (
              <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => pick(t.id)} className={`relative min-h-11 shrink-0 rounded-full px-4 text-[14px] font-bold transition-colors ${tab === t.id ? 'bg-night text-oat' : 'text-ink/60 hover:text-ink'}`}>
                {t.name}
              </button>
            ))}
          </div>
        </div>
        <div className="shop py-10">
          <div ref={grid} className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
            {shown.map((p, i) => (
              <div key={p.id} data-flip-id={p.id}>
                <ProductCard p={p} badge={tab === 'best' && i < 2 ? 'Bestseller' : undefined} />
              </div>
            ))}
          </div>
          <SampleNote className="mt-6 text-center" />
        </div>
      </section>

      {/* FINISHES MARQUEE */}
      <section className="overflow-hidden border-y border-line bg-white py-5" aria-label="Finishes we print">
        <div data-marquee className="marquee-row">
          {[0, 1].map((k) => (
            <div key={k} className="flex shrink-0 items-center">
              {['Matte', 'Gloss', 'Foil accents', 'Spot UV', 'Transparent', 'Kraft', 'Waterproof vinyl', 'Textured card', 'Rounded corners', 'Die-cut'].map((f) => (
                <span key={f} className="flex items-center whitespace-nowrap px-6 text-[clamp(1.4rem,3vw,2.4rem)] font-extrabold tracking-tight text-plum">
                  {f}
                  <span className="ml-12 inline-block h-2.5 w-2.5 rounded-full bg-clay" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* TRUST */}
      <section className="shop py-20 text-center">
        <span data-rise className="label inline-block rounded-full bg-[#e9f0e4] px-3 py-1.5 text-moss">Your local printer, now online</span>
        <Words text="Printing partners for Meghalaya MUN 2026." className="mx-auto mt-4 max-w-[18ch] text-[clamp(1.9rem,4vw,3.2rem)] font-extrabold leading-[1.05] tracking-[-0.03em]" em={['MUN', '2026']} />
        <p data-rise className="mx-auto mt-4 max-w-xl text-ink/65">IDs, documents, booklets and mementos for the 7th Meghalaya Model United Nations, alongside Megha Print Xpress. Now the same team prints for you, online.</p>
        <div data-stagger className="mx-auto mt-10 grid max-w-4xl grid-cols-2 gap-3 md:grid-cols-4">
          {TRUST.map((t) => (
            <div key={t.t} className="flex items-center gap-3 rounded-2xl border border-line bg-white p-4 text-left">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-tile text-plum2"><Icon name={t.icon} size={20} /></span>
              <span>
                <span className="block text-[14px] font-bold leading-tight">{t.t}</span>
                <span className="text-[12px] text-ink/55">{t.d}</span>
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* OUR WORK REEL */}
      <section className="pb-20">
        <div className="shop mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p data-rise className="label text-clay">Made by The Roots</p>
            <Words text="Real jobs, printed and set up in Shillong." className="mt-2 max-w-[20ch] text-[clamp(1.7rem,3.4vw,2.6rem)] font-extrabold leading-[1.08] tracking-[-0.03em]" em={['Shillong.']} />
          </div>
          <a data-rise href="https://www.instagram.com/therootsshillong/" target="_blank" rel="noreferrer" className="btn btn-line">More on Instagram ↗</a>
        </div>
        <div data-reel className="reel-scroller">
          <div className="reel-row flex gap-4 px-4 sm:px-6 lg:px-[max(24px,calc((100vw-1240px)/2+24px))]">
            {OUR_WORK.map((w) => (
              <figure key={w.title} className="reel-frame relative overflow-hidden rounded-2xl bg-tile">
                <img src={w.img} alt={w.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 hover:scale-105" />
                <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-night/85 to-transparent p-4 pt-12 text-oat">
                  <span className="label block text-oat/70">{w.note}</span>
                  <span className="text-[15px] font-bold">{w.title}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
        <p className="label mt-3 px-4 text-ink/45 [html:not(.touch)_&]:hidden">Swipe →</p>
      </section>

      {/* HOW IT WORKS */}
      <section className="bg-white py-20">
        <div className="shop grid gap-12 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="lg:sticky lg:top-32 lg:self-start">
            <p data-rise className="label text-clay">How it works</p>
            <Words text="From your idea to your hands, in four steps." className="mt-2 text-[clamp(1.8rem,3.6vw,2.8rem)] font-extrabold leading-[1.06] tracking-[-0.03em]" em={['four']} />
            <p data-rise className="mt-4 max-w-md text-ink/65">Questions at any step? We're on WhatsApp at +91 89748 94165.</p>
          </div>
          <div data-steps className="relative">
            <svg className="absolute left-[19px] top-2 h-[calc(100%-16px)] w-6 overflow-visible" viewBox="0 0 24 400" preserveAspectRatio="none" aria-hidden="true">
              <path data-step-line d="M4 0 C 14 60, -4 120, 6 200 S 16 330, 4 400" fill="none" stroke="#b4603f" strokeWidth="2" vectorEffect="non-scaling-stroke" />
            </svg>
            <ol className="grid gap-10">
              {STEPS.map((s, i) => (
                <li key={s.t} data-step className="relative grid grid-cols-[40px_1fr] gap-5">
                  <span data-node className="relative z-10 grid h-10 w-10 place-items-center rounded-full bg-plum font-bold text-oat">{i + 1}</span>
                  <span data-rise>
                    <span className="block text-xl font-extrabold">{s.t}</span>
                    <span className="mt-1 block text-ink/65">{s.d}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* SHOP BY OCCASION */}
      <section className="shop py-20">
        <p data-rise className="label text-clay">Shop by occasion</p>
        <Words text="Whatever you're planning, we print for it." className="mt-2 max-w-[20ch] text-[clamp(1.8rem,3.6vw,2.8rem)] font-extrabold leading-[1.06] tracking-[-0.03em]" em={['planning,']} />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {OCCASIONS.map((o) => (
            <a key={o.t} href={href(o.link)} className="group relative block aspect-[4/5] overflow-hidden rounded-2xl bg-tile" data-clip>
              <img src={o.img} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-night/90 via-night/40 to-transparent p-5 pt-16 text-oat">
                <span className="block text-xl font-extrabold">{o.t}</span>
                <span className="text-[13px] text-oat/80">{o.d}</span>
                <span className="mt-3 flex items-center gap-1 text-[13px] font-bold text-[#f0b08f]">Shop <Icon name="arrow" size={16} className="transition-transform group-hover:translate-x-1" /></span>
              </span>
            </a>
          ))}
        </div>
      </section>

      {/* CATEGORIES QUICK GRID */}
      <section className="shop pb-6">
        <div data-stagger className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          {CATEGORIES.map((c) => {
            const p = PRODUCTS.find((x) => x.category === c.id && !x.realWork) ?? PRODUCTS.find((x) => x.category === c.id)!;
            return (
              <a key={c.id} href={href(`category/${c.id}`)} className="pcard group flex flex-col items-center rounded-2xl border border-line bg-white p-3 text-center">
                <div className="card-tile aspect-square w-full">
                  <img src={p.images[0]} alt="" loading="lazy" className={`pimg h-full w-full ${p.realWork ? 'object-cover' : 'object-contain'}`} />
                </div>
                <span className="mt-2 text-[14px] font-bold leading-tight">{c.name}</span>
              </a>
            );
          })}
        </div>
      </section>

      {/* CTA */}
      <section className="shop py-16">
        <div className="hero-grad relative overflow-hidden rounded-3xl px-6 py-14 text-center text-oat sm:px-12">
          <Words text="Something custom in mind?" className="text-[clamp(1.8rem,4vw,3rem)] font-extrabold tracking-[-0.03em]" em={['custom']} />
          <p data-rise className="mx-auto mt-3 max-w-lg text-oat/80">Event kits, packaging runs, signage for your shop. Tell us what you need and we'll send a quote.</p>
          <a data-rise data-magnetic href={wa('Hi The Roots, I have a custom print job.')} target="_blank" rel="noreferrer" className="btn btn-clay mt-7"><Icon name="whatsapp" size={18} /> WhatsApp +91 89748 94165</a>
        </div>
      </section>
    </div>
  );
}
