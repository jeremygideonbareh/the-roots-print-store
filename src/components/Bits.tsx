import { Fragment, useEffect, useRef, type ElementType } from 'react';
import { CONTACT, LOGO_INK, fromPrice, inr, wa, units, isPhoto, type Product } from '../data/catalog';
import { href } from '../lib/router';
import { gsap, motionOff, setMotion, ScrollTrigger } from '../lib/motion';
import Icon from './Icon';

/** Heading split into masked words for the reveal; screen readers get the sentence once. */
export function Words({ as: Tag = 'h2', text, className = '', em = [] }: { as?: ElementType; text: string; className?: string; em?: string[] }) {
  const words = text.split(' ');
  return (
    <Tag data-words className={className} aria-label={text}>
      {words.map((w, i) => (
        <Fragment key={i}>
          <span className="w" aria-hidden="true">
            <span className={em.includes(w.replace(/[.,!?]/g, '')) ? 'font-display font-medium italic text-clay' : undefined}>{w}</span>
          </span>
          {i < words.length - 1 ? ' ' : ''}
        </Fragment>
      ))}
    </Tag>
  );
}

export function ProductCard({ p, badge }: { p: Product; badge?: string }) {
  return (
    <a href={href(`product/${p.id}`)} className="pcard group block">
      <div className="card-tile aspect-square">
        <img src={p.images[0]} alt={p.name} loading="lazy" className={`pimg h-full w-full ${isPhoto(p.images[0]) ? 'object-cover' : 'object-contain p-2'}`} />
        {badge && <span className="label absolute left-3 top-3 rounded-full bg-clay px-2.5 py-1 text-[10px] text-white">{badge}</span>}
        {isPhoto(p.images[0]) && <span className="label absolute bottom-3 left-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] text-plum">Our work</span>}
        <span className="pcta absolute inset-x-3 bottom-3 flex items-center justify-between rounded-xl bg-night px-3 py-2.5 text-[13px] font-bold text-oat">
          Customise <Icon name="arrow" size={18} />
        </span>
      </div>
      <p className="mt-3 text-[15px] font-bold leading-snug text-ink group-hover:text-clay">{p.name}</p>
      <p className="mt-0.5 text-[13px] text-ink/55">
        {units(p.moq, p.unit)} from <span className="font-semibold text-ink/80">{inr(fromPrice(p))}</span>*
      </p>
    </a>
  );
}

/** Price footnote shown wherever sample prices appear. */
export function SampleNote({ className = '' }: { className?: string }) {
  return <p className={`text-[12px] text-ink/50 ${className}`}>* Sample prices for this demo store, GST included. Final prices are set by The Roots.</p>;
}

const WORD = 'Tynrai';

export function Footer() {
  const root = useRef<HTMLElement>(null);
  const off = typeof document !== 'undefined' && document.documentElement.classList.contains('motion-off');
  useEffect(() => {
    if (!root.current || motionOff()) return;
    const letters = root.current.querySelectorAll('[data-letter]');
    const t = gsap.fromTo(letters, { yPercent: 110, rotate: (i) => (i % 2 ? 7 : -7) }, { yPercent: 0, rotate: 0, ease: 'none', stagger: 0.08, scrollTrigger: { trigger: root.current.querySelector('[data-bigword]'), start: 'top bottom', end: 'bottom bottom', scrub: true } });
    return () => {
      t.scrollTrigger?.kill();
      t.kill();
      ScrollTrigger.refresh();
    };
  }, []);
  return (
    <footer ref={root} className="mt-12 overflow-hidden bg-tile">
      <div className="shop grid gap-10 pb-6 pt-14 md:grid-cols-[1fr_1fr_1fr_1.3fr]">
        <div>
          <p className="mb-3 font-bold">Shop</p>
          {[['Stickers & Labels', 'category/stickers'], ['Weddings & Invitations', 'category/weddings'], ['Event Printing', 'category/events'], ['Cards & Stationery', 'category/stationery'], ['Packaging', 'category/packaging'], ['Bulk / B2B', 'bulk']].map(([l, h]) => (
            <a key={l} href={href(h)} className="block py-1 text-[14px] text-plum2 hover:text-clay">{l}</a>
          ))}
        </div>
        <div>
          <p className="mb-3 font-bold">Help</p>
          <a href={href('track')} className="block py-1 text-[14px] text-plum2 hover:text-clay">Track your order</a>
          <a href={wa('Hi The Roots, I need help with an order.')} target="_blank" rel="noreferrer" className="block py-1 text-[14px] text-plum2 hover:text-clay">Help with an order</a>
          <a href={wa('Hi The Roots, could you check my file before I order?')} target="_blank" rel="noreferrer" className="block py-1 text-[14px] text-plum2 hover:text-clay">Check my design file</a>
          <a href={wa('Hi The Roots, I would like a custom quote.')} target="_blank" rel="noreferrer" className="block py-1 text-[14px] text-plum2 hover:text-clay">Custom quote</a>
        </div>
        <div>
          <p className="mb-3 font-bold">The Roots</p>
          <a href={CONTACT.services} target="_blank" rel="noreferrer" className="block py-1 text-[14px] text-plum2 hover:text-clay">Events & live streaming ↗</a>
          <a href={CONTACT.services} target="_blank" rel="noreferrer" className="block py-1 text-[14px] text-plum2 hover:text-clay">Photo & video ↗</a>
          <a href={CONTACT.instagram} target="_blank" rel="noreferrer" className="block py-1 text-[14px] text-plum2 hover:text-clay">Instagram ↗</a>
          <a href={CONTACT.youtube} target="_blank" rel="noreferrer" className="block py-1 text-[14px] text-plum2 hover:text-clay">YouTube ↗</a>
          <a href={CONTACT.facebook} target="_blank" rel="noreferrer" className="block py-1 text-[14px] text-plum2 hover:text-clay">Facebook ↗</a>
        </div>
        <div>
          <img src={LOGO_INK} alt="The Roots — Ki Thied Tynrai" className="w-44" loading="lazy" />
          <p className="mt-4 flex items-start gap-2 text-[14px]"><Icon name="mail" size={18} className="mt-0.5 shrink-0 text-clay" /> {CONTACT.email}</p>
          <p className="mt-2 flex items-start gap-2 text-[14px]"><Icon name="phone" size={18} className="mt-0.5 shrink-0 text-clay" /> {CONTACT.phoneLabel} (call / WhatsApp)</p>
          <p className="mt-2 flex items-start gap-2 text-[14px]"><Icon name="pin" size={18} className="mt-0.5 shrink-0 text-clay" /> {CONTACT.address}</p>
          <p className="mt-4 text-[13px] text-ink/55">Payments by UPI, cards and net banking (Razorpay). GST invoice on every order.</p>
        </div>
      </div>
      <div data-bigword className="flex justify-center overflow-hidden px-4 pb-[0.16em]" aria-hidden="true">
        {WORD.split('').map((l, i) => (
          <span key={i} data-letter className="font-display inline-block text-[clamp(4rem,20vw,17rem)] font-semibold italic leading-[0.82] text-plum">{l}</span>
        ))}
      </div>
      <div className="shop flex flex-col gap-3 border-t border-ink/10 py-5 text-[12.5px] text-ink/55 sm:flex-row sm:items-center sm:justify-between">
        <p>© 2026 The Roots (Ki Thied Tynrai), Shillong. Concept store demo with sample prices; no real payments are taken.</p>
        <button type="button" onClick={() => setMotion(off)} className="label inline-flex min-h-10 items-center self-start rounded-full border border-ink/20 px-3 hover:border-ink sm:self-auto" aria-pressed={!off}>
          Motion: {off ? 'Off' : 'On'}
        </button>
      </div>
    </footer>
  );
}
