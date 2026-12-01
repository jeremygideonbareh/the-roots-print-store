import { useRef } from 'react';
import { gsap, useGSAP, motionOff } from '../lib/motion';
import { LOGO_LIGHT, productImg } from '../data/catalog';

const preload = (src: string) =>
  new Promise<void>((r) => {
    const i = new Image();
    i.onload = i.onerror = () => r();
    i.src = src;
  });

// Measured on the wordmark file (1563×660): the "THE" disc and the tagline band
const VB = { w: 1563, h: 660 };
const DISC = { cx: 582, cy: 309, r: 169 };
const TAG_TOP = 88;
const TAG_LEFT = 52;

/**
 * The Roots' wordmark assembles itself: a feathered sweep reveals it, a clay ring traces the
 * "THE" disc as the store's first images load, the tagline writes in, and then the mark shrinks
 * into its place in the header while the plum fades into the hero.
 */
export default function Loader({ onDone }: { onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const off = motionOff();
      const seen = (() => {
        try {
          return sessionStorage.getItem('roots-store-seen') === '1';
        } catch {
          return false;
        }
      })();
      const k = off ? 0.2 : seen ? 0.5 : 0.9;
      let loaded = 0;
      const assets = ['hero_sticker', 'hero_card', 'hero_idcard', 'stickers'].map(productImg);
      const ready = Promise.race([Promise.all(assets.map((a) => preload(a).then(() => loaded++))), new Promise<void>((r) => setTimeout(r, 2600))]);

      const mark = q('[data-mark]')[0] as HTMLElement;
      const word = q('[data-word]')[0] as HTMLElement;
      const tag = q('[data-tag]')[0] as HTMLElement;
      const ring = q<SVGCircleElement>('[data-ring]')[0];
      const count = q('[data-count]')[0] as HTMLElement;
      const len = ring.getTotalLength();
      gsap.set(ring, { strokeDasharray: len, strokeDashoffset: len });

      const intro = gsap.timeline();
      intro
        .from(q('[data-meta]'), { yPercent: 110, duration: 0.7 * k, ease: 'power3.out', stagger: 0.06 }, 0)
        .fromTo(word, { '--p': '-16%' }, { '--p': '118%', duration: 1.5 * k, ease: 'power2.inOut' }, 0.15)
        .fromTo(word, { y: 16, filter: 'blur(10px)' }, { y: 0, filter: 'blur(0px)', duration: 1.3 * k, ease: 'expo.out' }, 0.2)
        .fromTo(mark, { scale: 0.94 }, { scale: 1, duration: 2 * k, ease: 'expo.out' }, 0.15)
        .fromTo(tag, { clipPath: `inset(${TAG_TOP}% 100% 0% ${TAG_LEFT}%)`, autoAlpha: 0 }, { clipPath: `inset(${TAG_TOP}% 0% 0% ${TAG_LEFT}%)`, autoAlpha: 1, duration: 0.8 * k, ease: 'power2.out' }, 1.15 * k);

      const prog = { v: 0 };
      const fill = gsap.to(prog, {
        v: 1,
        duration: 2 * k,
        ease: 'power1.inOut',
        onUpdate: () => {
          const v = Math.min(prog.v, 0.15 + (loaded / assets.length) * 0.85);
          gsap.set(ring, { strokeDashoffset: len * (1 - v) });
          count.textContent = String(Math.round(v * 100)).padStart(3, '0');
        },
      });

      Promise.all([ready, intro.then(), fill.then()]).then(() => {
        count.textContent = '100';
        try {
          sessionStorage.setItem('roots-store-seen', '1');
        } catch {
          // fine
        }
        const target = document.querySelector<HTMLElement>('[data-header-logo]')?.getBoundingClientRect();
        const box = mark.getBoundingClientRect();
        const fly = target && target.width && !off ? { x: target.left - box.left, y: target.top - box.top, scale: target.width / box.width } : { x: 0, y: 0, scale: 1 };
        gsap
          .timeline({
            onComplete: () => {
              window.dispatchEvent(new Event('roots:logo-landed'));
              onDone();
            },
          })
          .to(ring, { strokeDashoffset: 0, duration: 0.2 }, 0)
          .to(q('[data-meta], [data-count-wrap], [data-ring], [data-ring-track]'), { autoAlpha: 0, duration: 0.4, ease: 'power2.in' }, 0.05)
          .to(mark, { ...fly, transformOrigin: '0% 0%', duration: off ? 0.01 : 1.05, ease: 'expo.inOut' }, 0.2)
          .call(() => {
            document.documentElement.classList.remove('is-loading');
            window.dispatchEvent(new Event('roots:reveal'));
          }, [], 0.45)
          .to(q('[data-veil]'), { autoAlpha: 0, duration: 0.8, ease: 'power2.inOut' }, 0.5);
      });
    },
    { scope: root },
  );

  return (
    <div ref={root} data-loader className="pointer-events-none fixed inset-0 z-[100] overflow-hidden text-oat">
      <div data-veil className="hero-grad pointer-events-auto absolute inset-0" />
      <div className="absolute left-5 top-5 overflow-hidden sm:left-10 sm:top-8">
        <p data-meta className="label">Print store · Shillong</p>
      </div>
      <div className="absolute right-5 top-5 hidden overflow-hidden sm:right-10 sm:top-8 sm:block">
        <p data-meta className="label">Stickers · Invitations · Events · Packaging</p>
      </div>
      <div className="absolute inset-0 flex items-center justify-center px-6">
        <div data-mark className="relative w-[min(76vw,560px)]" style={{ aspectRatio: `${VB.w} / ${VB.h}` }}>
          <img
            data-word
            src={LOGO_LIGHT}
            alt="The Roots — Ki Thied Tynrai"
            className="loader-word absolute inset-0 h-full w-full"
            style={{ clipPath: `polygon(0 0, 100% 0, 100% ${TAG_TOP}%, ${TAG_LEFT}% ${TAG_TOP}%, ${TAG_LEFT}% 100%, 0 100%)` }}
          />
          <img data-tag src={LOGO_LIGHT} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full opacity-0" style={{ clipPath: `inset(${TAG_TOP}% 100% 0% ${TAG_LEFT}%)` }} />
          <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" viewBox={`0 0 ${VB.w} ${VB.h}`} aria-hidden="true">
            <circle data-ring-track cx={DISC.cx} cy={DISC.cy} r={DISC.r + 28} fill="none" stroke="rgba(239,232,223,0.18)" strokeWidth="6" />
            <circle data-ring cx={DISC.cx} cy={DISC.cy} r={DISC.r + 28} fill="none" stroke="#d98a63" strokeWidth="7" strokeLinecap="round" transform={`rotate(-90 ${DISC.cx} ${DISC.cy})`} />
          </svg>
        </div>
      </div>
      <div data-count-wrap className="absolute inset-x-0 bottom-6 flex items-center justify-center gap-3 sm:bottom-9" aria-hidden="true">
        <span className="label tabular-nums" data-count>000</span>
        <span className="label text-oat/50">Ki Thied Tynrai</span>
      </div>
    </div>
  );
}
