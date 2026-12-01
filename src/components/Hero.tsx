import { useEffect, useRef, useState } from 'react';
import { photo, wa } from '../data/catalog';
import { gsap, useGSAP, motionOff, isTouch } from '../lib/motion';
import { Confetti } from '../lib/confetti';
import Icon from './Icon';

const base = import.meta.env.BASE_URL;
// each cycling word and the real job behind it (The Roots' own Instagram photos)
const SLIDES = [
  { word: 'wedding.', img: `${base}img/photos/hero-DYzf7cOCWPY_02.webp`, pos: '50% 30%', caption: 'Weddings · photographed and printed by The Roots' },
  { word: 'festival.', img: `${base}img/photos/hero-DXJqCPyielC_01.webp`, pos: '50% 45%', caption: 'Shillong International Film Festival 2026 · set by The Roots' },
  { word: 'stage.', img: `${base}img/photos/hero-DSOAJH6k9fC_01.webp`, pos: '50% 38%', caption: 'Akcent live in Shillong · shot by The Roots' },
  { word: 'team.', img: `${base}img/photos/hero-DW8gEneCbJb_02.webp`, pos: '50% 28%', caption: 'Shillong Lajong FC 2026 kit · designed by The Roots' },
];
const HOLD = 4.6; // seconds per photo

/**
 * Full-bleed photo hero, built after the structure of an award-winning photo studio site:
 * a giant staggered serif headline over a real photo whose last word (and photo) keeps changing,
 * paper confetti falling, and a scroll sequence where the words part, a small print rises,
 * and the whole photo shrinks into a framed card on the page.
 */
export default function Hero({ onSearch }: { onSearch: () => void }) {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [slide, setSlide] = useState(0);
  const [typed, setTyped] = useState('');

  // photo + word cycle, starting once the loader has handed over
  useEffect(() => {
    if (motionOff()) return;
    let t = 0;
    const go = () => {
      t = window.setInterval(() => setSlide((s) => (s + 1) % SLIDES.length), HOLD * 1000);
    };
    if (document.documentElement.classList.contains('is-loading')) window.addEventListener('roots:reveal', go, { once: true });
    else go();
    return () => {
      window.removeEventListener('roots:reveal', go);
      clearInterval(t);
    };
  }, []);

  // crossfade with a slow push-in, and the word rolls up into the next one
  const firstRun = useRef(true);
  useEffect(() => {
    if (!root.current || motionOff()) return;
    const q = gsap.utils.selector(root);
    const imgs = q('[data-slide]');
    if (firstRun.current) {
      // first paint: only the opening photo and word are showing, nothing sweeps through
      firstRun.current = false;
      imgs.forEach((im, i) => gsap.set(im, { autoAlpha: i === slide ? 1 : 0, zIndex: i === slide ? 2 : 1 }));
      q('[data-word]').forEach((w, i) => gsap.set(w, { yPercent: i === slide ? 0 : 110 }));
      return;
    }
    imgs.forEach((im, i) => {
      if (i === slide) {
        gsap.set(im, { zIndex: 2 });
        gsap.fromTo(im, { autoAlpha: 0, scale: 1.12 }, { autoAlpha: 1, scale: 1.04, duration: 1.1, ease: 'power2.out', overwrite: true });
        gsap.to(im, { scale: 1, duration: HOLD, ease: 'none', delay: 1.1 });
      } else {
        gsap.set(im, { zIndex: 1 });
        gsap.to(im, { autoAlpha: 0, duration: 0.9, delay: 0.25, ease: 'power1.inOut', overwrite: true });
      }
    });
    const words = q('[data-word]');
    words.forEach((w, i) => {
      // the old word leaves first, then the new one rises, so two words never share the line
      if (i === slide) gsap.fromTo(w, { yPercent: 110 }, { yPercent: 0, duration: 0.95, ease: 'expo.out', delay: 0.5, overwrite: true });
      else if (gsap.getProperty(w, 'yPercent') === 0) gsap.to(w, { yPercent: -110, duration: 0.45, ease: 'power3.in', overwrite: true });
      else gsap.set(w, { yPercent: 110 });
    });
  }, [slide]);

  // search placeholder types real products
  useEffect(() => {
    const list = ['wedding invitations', 'event ID cards', 'round stickers', 'business cards', 'paper bags'];
    if (motionOff()) {
      setTyped(list[0]);
      return;
    }
    let i = 0;
    let n = 0;
    let dir = 1;
    const t = setInterval(() => {
      n += dir;
      if (n > list[i].length + 14) dir = -1;
      if (n <= 0) {
        dir = 1;
        i = (i + 1) % list.length;
      }
      setTyped(list[i].slice(0, Math.max(0, Math.min(n, list[i].length))));
    }, 75);
    return () => clearInterval(t);
  }, []);

  // falling paper
  useEffect(() => {
    if (!canvas.current || motionOff()) return;
    const c = new Confetti(canvas.current, isTouch() ? 26 : 46, isTouch() ? 1.25 : 1.5);
    c.start();
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? c.start() : c.stop()));
    io.observe(canvas.current);
    const mv = (e: PointerEvent) => c.setWind((e.clientX / innerWidth - 0.5) * 1.6);
    window.addEventListener('pointermove', mv, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener('pointermove', mv);
      c.destroy();
    };
  }, []);

  useGSAP(
    () => {
      if (motionOff()) return;
      const q = gsap.utils.selector(root);
      const lines = q('[data-line]');
      // intro after the loader: the media settles, each line slides up out of its mask
      gsap.set(lines.map((l) => l.firstElementChild), { yPercent: 115 });
      gsap.set(q('[data-hero-bar] > *'), { y: 24, autoAlpha: 0 });
      gsap.set(q('[data-media]'), { scale: 1.12 });
      const intro = () =>
        gsap
          .timeline()
          .to(q('[data-media]'), { scale: 1, duration: 2.2, ease: 'expo.out' }, 0)
          .to(lines.map((l) => l.firstElementChild), { yPercent: 0, duration: 1.3, ease: 'expo.out', stagger: 0.09 }, 0.15)
          .to(q('[data-hero-bar] > *'), { y: 0, autoAlpha: 1, duration: 0.9, ease: 'power3.out', stagger: 0.08 }, 0.7);
      if (document.documentElement.classList.contains('is-loading')) window.addEventListener('roots:reveal', intro, { once: true });
      else intro();

      // scroll story: words part, a small print rises with the tagline, the photo shrinks into a card
      const touch = isTouch();
      const tl = gsap.timeline({
        scrollTrigger: touch
          ? { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true }
          : { trigger: root.current, start: 'top top', end: () => `+=${innerHeight * 1.7}`, scrub: true, pin: true, anticipatePin: 1 },
      });
      const dirs = [-1, -1, 1, 1];
      lines.forEach((l, i) => tl.to(l, { xPercent: dirs[i] * (28 + i * 6), yPercent: -40 - i * 10, autoAlpha: 0, ease: 'power1.in', duration: 0.42 }, 0));
      tl.to(q('[data-hero-bar]'), { y: 40, autoAlpha: 0, duration: 0.25, ease: 'power1.in' }, 0)
        .to(q('[data-scrim]'), { opacity: 0.6, duration: 0.4 }, 0.05);
      if (!touch) {
        tl.fromTo(q('[data-inset]'), { yPercent: 120, rotate: 8, autoAlpha: 0 }, { yPercent: 0, rotate: -3, autoAlpha: 1, duration: 0.4, ease: 'power2.out' }, 0.18)
          .fromTo(q('[data-tag] > *'), { y: 36, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.25, stagger: 0.05, ease: 'power2.out' }, 0.36)
          .to({}, { duration: 0.18 })
          .to(q('[data-inset], [data-tag]'), { autoAlpha: 0, y: -30, duration: 0.2, ease: 'power1.in' }, 0.82)
          .fromTo(q('[data-frame]'), { clipPath: 'inset(0% 0% 0% 0% round 0px)' }, { clipPath: 'inset(9% 7% 9% 7% round 28px)', duration: 0.4, ease: 'power2.inOut' }, 0.9)
          .to(q('[data-scrim]'), { opacity: 0.25, duration: 0.3 }, 0.95)
          .fromTo(q('[data-cap]'), { y: 20, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.2 }, 1.1)
          .to({}, { duration: 0.15 });
      }
    },
    { scope: root },
  );

  const s = SLIDES[slide];
  return (
    <section ref={root} data-hero className="relative -mt-[62px] h-[100svh] min-h-[600px] overflow-hidden bg-paper text-oat" aria-label="The Roots print store">
      <div data-frame className="absolute inset-0 overflow-hidden bg-night">
        <div data-media className="absolute inset-0">
          {SLIDES.map((sl, i) => (
            <img
              key={sl.img}
              data-slide
              src={sl.img}
              alt={i === slide ? sl.caption : ''}
              aria-hidden={i !== slide}
              className="absolute inset-0 h-full w-full object-cover"
              style={{ objectPosition: sl.pos, opacity: i === 0 ? 1 : 0 }}
            />
          ))}
        </div>
        <div data-scrim className="absolute inset-0 bg-[linear-gradient(180deg,rgba(20,16,18,0.55)_0%,rgba(20,16,18,0.15)_38%,rgba(20,16,18,0.2)_62%,rgba(20,16,18,0.7)_100%)] opacity-100" />
        <canvas ref={canvas} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" />
        <div data-cap className="pointer-events-none absolute inset-x-[9%] bottom-[12%] flex items-end justify-between gap-4 opacity-0">
          <p className="label text-oat/85">{s.caption}</p>
          <a href="#work" className="pointer-events-auto label flex items-center gap-1 text-oat hover:text-[#f0b08f]">See our work <Icon name="arrow" size={14} /></a>
        </div>
      </div>

      {/* the headline: four staggered lines; the last word cycles with the photo */}
      <h1 className="font-display pointer-events-none absolute inset-x-0 top-[13%] z-10 px-[4vw] text-[clamp(3.4rem,10.5vw,11.5rem)] font-light leading-[0.9] tracking-[-0.035em] sm:top-[12%]" aria-label={`Printed for every ${s.word}`}>
        <span data-line className="block overflow-hidden pl-[8vw]" aria-hidden="true"><span className="block">Printed</span></span>
        <span data-line className="block overflow-hidden" aria-hidden="true"><span className="block">for</span></span>
        <span data-line className="block overflow-hidden text-right" aria-hidden="true"><span className="block">every</span></span>
        <span data-line className="relative block h-[1.02em] overflow-hidden pl-[14vw]" aria-hidden="true">
          <span className="relative block h-full">
            {SLIDES.map((sl, i) => (
              <span key={sl.word} data-word className="absolute left-0 top-0 block italic text-[#f6d6c2]" style={{ transform: i === 0 ? 'none' : 'translateY(110%)' }}>
                {sl.word}
              </span>
            ))}
          </span>
        </span>
      </h1>

      {/* small print that rises mid-scroll, with the tagline */}
      <div data-inset className="pointer-events-none absolute left-[calc(50%-9vw)] top-[16%] z-10 hidden aspect-[3/4] w-[18vw] max-w-[260px] overflow-hidden rounded-2xl opacity-0 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)] md:block" aria-hidden="true">
        <img src={photo('DQrJbURidEP_01')} alt="" className="h-full w-full object-cover" />
      </div>
      <div data-tag className="pointer-events-none absolute inset-x-0 bottom-[13%] z-10 hidden flex-col items-center gap-4 px-6 text-center md:flex">
        <p className="max-w-xl text-[clamp(1.2rem,1.8vw,1.6rem)] font-medium leading-snug opacity-0">Invitations, stickers, event passes and packaging, printed in Shillong. You approve a proof before anything prints.</p>
        <a href="#shop" className="btn btn-clay pointer-events-auto opacity-0">Start shopping <Icon name="arrow" size={18} /></a>
      </div>

      {/* bottom bar: what it is, search, and the shop buttons, visible from the first frame */}
      <div data-hero-bar className="absolute inset-x-0 bottom-0 z-10 flex flex-col gap-4 px-[4vw] pb-6 sm:pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-md">
          <p className="label text-oat/75">The Roots · Ki Thied Tynrai · Shillong</p>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[14.5px] text-oat/90">
            <span className="flex items-center gap-1.5"><Icon name="bag" size={16} className="text-[#f0b08f]" />Low minimums</span>
            <span className="flex items-center gap-1.5"><Icon name="shield" size={16} className="text-[#f0b08f]" />Free proof before print</span>
            <span className="flex items-center gap-1.5"><Icon name="truck" size={16} className="text-[#f0b08f]" />Pickup or courier</span>
          </p>
        </div>
        <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center lg:w-auto">
          <button type="button" onClick={onSearch} className="flex min-h-12 flex-1 items-center gap-3 rounded-full border border-white/25 bg-white/10 px-5 text-left text-oat backdrop-blur-md transition-colors hover:bg-white/20 lg:w-[340px] lg:flex-none" aria-label="Search products">
            <Icon name="search" size={18} />
            <span className="truncate text-[15px] text-oat/70">Search <span className="caret text-oat">{typed}</span></span>
          </button>
          <div className="flex gap-3">
            <a href="#shop" className="btn btn-clay flex-1 rounded-full sm:flex-none">Shop now <Icon name="arrow" size={18} /></a>
            <a href={wa('Hi The Roots, could I get a quote?')} target="_blank" rel="noreferrer" className="btn flex-1 rounded-full border border-white/30 text-oat hover:text-ink sm:flex-none">Get a quote</a>
          </div>
        </div>
      </div>
    </section>
  );
}
