import { useEffect, useRef, useState } from 'react';
import { CATEGORIES, CONTACT, LOGO_LIGHT, PRODUCTS, wa, fromPrice, inr, type CategoryId } from '../data/catalog';
import { href } from '../lib/router';
import { useCart } from '../lib/cart';
import { gsap, getLenis, motionOff } from '../lib/motion';
import Icon from './Icon';

const SHORT: Record<CategoryId, string> = { stickers: 'Stickers & Labels', weddings: 'Weddings', events: 'Events', stationery: 'Stationery', signage: 'Signage', packaging: 'Packaging' };
const NAV: { label: string; cat?: CategoryId; link?: string }[] = [
  ...CATEGORIES.map((c) => ({ label: SHORT[c.id], cat: c.id })),
  { label: 'Bulk / B2B', link: href('bulk') },
];

/** Dark top bar with mega-menus, search overlay, cart and login; a drawer on phones. */
export default function Header({ onLogin, onSearch, overlay = false }: { onLogin: () => void; onSearch: () => void; overlay?: boolean }) {
  const cart = useCart();
  const [menu, setMenu] = useState<CategoryId | null>(null);
  const [drawer, setDrawer] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const closeT = useRef<number>();
  const logo = useRef<HTMLImageElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const [clear, setClear] = useState(overlay);

  // over the hero photo the bar is see-through; once the hero has gone by it turns solid
  useEffect(() => {
    if (!overlay) {
      setClear(false);
      return;
    }
    const check = () => {
      const hero = document.querySelector('[data-hero]');
      const spacer = hero?.closest('.pin-spacer');
      const box = (spacer ?? hero)?.getBoundingClientRect();
      if (!box) return setClear(false);
      // pinned on desktop: turn solid before the photo shrinks into its card
      setClear(spacer ? -box.top < innerHeight * 1.0 : box.bottom > 70);
    };
    check();
    window.addEventListener('scroll', check, { passive: true });
    const t = setInterval(check, 400);
    return () => {
      window.removeEventListener('scroll', check);
      clearInterval(t);
    };
  }, [overlay]);

  // any page change closes an open menu
  useEffect(() => {
    const close = () => {
      setMenu(null);
      setDrawer(false);
    };
    window.addEventListener('hashchange', close);
    return () => window.removeEventListener('hashchange', close);
  }, []);

  // the header logo waits for the loader's mark to land on it
  useEffect(() => {
    if (!document.documentElement.classList.contains('is-loading') || !logo.current) return;
    gsap.set(logo.current, { autoAlpha: 0 });
    const on = () => gsap.set(logo.current, { autoAlpha: 1 });
    window.addEventListener('roots:logo-landed', on, { once: true });
    return () => window.removeEventListener('roots:logo-landed', on);
  }, []);

  // mega panel: drops open with a clip wipe and its links rise in
  useEffect(() => {
    if (!menu || !panel.current || motionOff()) return;
    const p = panel.current;
    gsap.fromTo(p, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.5, ease: 'expo.out' });
    gsap.fromTo(p.querySelectorAll('[data-mi]'), { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.45, ease: 'power3.out', stagger: 0.025, delay: 0.08 });
  }, [menu]);

  useEffect(() => {
    document.documentElement.style.overflow = drawer ? 'hidden' : '';
    if (drawer) getLenis()?.stop();
    else getLenis()?.start();
  }, [drawer]);

  const openMenu = (c: CategoryId) => {
    window.clearTimeout(closeT.current);
    setMenu(c);
  };
  const closeSoon = () => {
    closeT.current = window.setTimeout(() => setMenu(null), 140);
  };

  const cat = CATEGORIES.find((c) => c.id === menu);
  const items = PRODUCTS.filter((p) => p.category === menu);
  const panelFor = (_id: CategoryId) =>
    cat && (
        <div ref={panel} className="absolute inset-x-0 top-full z-10 hidden border-b border-line bg-white text-ink shadow-[0_30px_60px_-30px_rgba(35,28,38,0.35)] lg:block" onMouseEnter={() => window.clearTimeout(closeT.current)} onMouseLeave={closeSoon}>
          <div className="shop grid grid-cols-[220px_1fr_auto] gap-10 py-7">
            <div className="border-r border-line pr-6">
              <p data-mi className="label mb-3 text-clay">{cat.name}</p>
              {cat.groups.map((g) => (
                <a data-mi key={g} href={href(`category/${cat.id}?g=${encodeURIComponent(g)}`)} onClick={() => setMenu(null)} className="block py-1.5 text-[14px] text-plum2 hover:text-clay">
                  {g}
                </a>
              ))}
              <a data-mi href={href(`category/${cat.id}`)} onClick={() => setMenu(null)} className="mt-3 inline-flex items-center gap-1 text-[13px] font-bold text-ink hover:text-clay">
                View all <Icon name="arrow" size={16} />
              </a>
            </div>
            <div className="grid grid-cols-2 content-start gap-x-10 gap-y-1 xl:grid-cols-3">
              {items.map((p) => (
                <a data-mi key={p.id} href={href(`product/${p.id}`)} onClick={() => setMenu(null)} className="py-1.5 text-[14px] text-ink hover:text-clay">
                  {p.name}
                </a>
              ))}
            </div>
            <div className="flex gap-4">
              {items.slice(0, 2).map((p) => (
                <a data-mi key={p.id} href={href(`product/${p.id}`)} onClick={() => setMenu(null)} className="pcard group block w-40">
                  <div className="card-tile aspect-square">
                    <img src={p.images[0]} alt="" className="pimg h-full w-full object-contain p-1" loading="lazy" />
                  </div>
                  <p className="mt-2 text-[13px] font-bold leading-tight">{p.name}</p>
                  <p className="text-[12px] text-ink/55">From {inr(fromPrice(p))}*</p>
                </a>
              ))}
            </div>
          </div>
        </div>
    );

  return (
    <header className="sticky top-0 z-50">
      <div className={`text-oat transition-[background-color,box-shadow,backdrop-filter] duration-500 ${clear && !menu ? 'bg-transparent' : 'bg-night shadow-[0_10px_30px_-20px_rgba(0,0,0,0.6)]'}`}>
        <div className="shop flex h-[62px] items-center gap-3">
          <button type="button" className="-ml-2 grid h-11 w-11 place-items-center lg:hidden" aria-label="Open menu" onClick={() => setDrawer(true)}>
            <Icon name="menu" />
          </button>
          <button type="button" className="grid h-11 w-11 place-items-center lg:hidden" aria-label="Search" onClick={onSearch}>
            <Icon name="search" />
          </button>
          <a href={href('')} className="mx-auto flex shrink-0 items-center lg:mx-0" aria-label="The Roots print store home">
            <img ref={logo} data-header-logo src={LOGO_LIGHT} alt="The Roots — Ki Thied Tynrai" className="h-9 w-auto sm:h-10" />
          </a>
          <nav
            ref={navRef}
            className="ml-6 hidden h-full items-stretch lg:flex"
            aria-label="Shop"
            onMouseLeave={closeSoon}
            onBlur={(e) => {
              if (!navRef.current?.contains(e.relatedTarget as Node)) setMenu(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setMenu(null);
            }}
          >
            {NAV.map((n) =>
              n.cat ? (
                <div key={n.label} className="flex">
                <a
                  href={href(`category/${n.cat}`)}
                  onMouseEnter={() => openMenu(n.cat!)}
                  onFocus={() => openMenu(n.cat!)}
                  className={`relative flex items-center whitespace-nowrap px-2.5 text-[13.5px] font-semibold transition-colors xl:px-3.5 ${menu === n.cat ? 'text-white' : 'text-oat/85 hover:text-white'}`}
                  aria-haspopup="true"
                >
                  {n.label}
                  <span className={`absolute inset-x-3 bottom-3 h-[2px] origin-left bg-clay transition-transform duration-300 ${menu === n.cat ? 'scale-x-100' : 'scale-x-0'}`} />
                </a>
                {menu === n.cat && panelFor(n.cat)}
                </div>
              ) : (
                <a key={n.label} href={n.link} onMouseEnter={() => setMenu(null)} className="flex items-center whitespace-nowrap px-2.5 text-[13.5px] font-semibold text-oat/85 hover:text-white xl:px-3.5">
                  {n.label}
                </a>
              ),
            )}
          </nav>
          <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
            <button type="button" className="hidden h-11 w-11 place-items-center rounded-full hover:bg-white/10 lg:grid" aria-label="Search" onClick={onSearch}>
              <Icon name="search" />
            </button>
            <a href={href('track')} className="hidden h-11 w-11 place-items-center rounded-full hover:bg-white/10 lg:grid" aria-label="Track your order" title="Track your order">
              <Icon name="truck" />
            </a>
            <a href={wa('Hi The Roots, I have a question about printing.')} target="_blank" rel="noreferrer" className="grid h-11 w-11 place-items-center rounded-full hover:bg-white/10" aria-label="WhatsApp The Roots">
              <Icon name="whatsapp" />
            </a>
            <button type="button" data-cart-btn className="relative grid h-11 w-11 place-items-center rounded-full hover:bg-white/10" aria-label={`Cart, ${cart.count} ${cart.count === 1 ? 'item' : 'items'}`} onClick={() => cart.setOpen(true)}>
              <Icon name="cart" />
              <span className="absolute right-1 top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-clay px-1 text-[11px] font-bold text-white">{cart.count}</span>
            </button>
            <button type="button" onClick={onLogin} className="ml-1 hidden items-center gap-2 rounded-lg px-3 py-2 text-[13.5px] font-semibold hover:bg-white/10 sm:flex">
              <Icon name="user" size={20} /> <span className="whitespace-nowrap">Log in</span>
            </button>
          </div>
        </div>
      </div>

      {/* phone drawer */}
      <div className={`fixed inset-0 z-[60] bg-night/50 transition-opacity duration-300 lg:hidden ${drawer ? 'opacity-100' : 'pointer-events-none opacity-0'}`} onClick={() => setDrawer(false)} aria-hidden="true" />
      <aside
        className={`fixed inset-y-0 left-0 z-[61] flex w-[86%] max-w-sm flex-col overflow-y-auto bg-paper transition-transform duration-500 lg:hidden ${drawer ? 'translate-x-0' : '-translate-x-full'}`}
        style={{ transitionTimingFunction: 'cubic-bezier(0.76,0,0.24,1)' }}
        aria-label="Menu"
        aria-hidden={!drawer}
        ref={(el) => {
          if (el) el.inert = !drawer;
        }}
      >
        <div className="flex items-center justify-between bg-night px-4 py-3 text-oat">
          <img src={LOGO_LIGHT} alt="The Roots" className="h-8" />
          <button type="button" className="grid h-11 w-11 place-items-center" aria-label="Close menu" onClick={() => setDrawer(false)}>
            <Icon name="close" />
          </button>
        </div>
        <nav className="flex-1 px-4 py-3" aria-label="Shop">
          {CATEGORIES.map((c) => (
            <details key={c.id} className="group border-b border-line">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between font-bold">
                {c.name}
                <Icon name="down" size={18} className="transition-transform group-open:rotate-180" />
              </summary>
              <div className="pb-3 pl-1">
                {PRODUCTS.filter((p) => p.category === c.id).map((p) => (
                  <a key={p.id} href={href(`product/${p.id}`)} onClick={() => setDrawer(false)} className="flex min-h-10 items-center gap-3 text-[14px] text-ink/80">
                    <img src={p.images[0]} alt="" className="h-8 w-8 rounded-md bg-tile object-contain" loading="lazy" />
                    {p.name}
                  </a>
                ))}
                <a href={href(`category/${c.id}`)} onClick={() => setDrawer(false)} className="mt-1 inline-flex min-h-10 items-center gap-1 text-[13px] font-bold text-clay">
                  View all {c.name}
                </a>
              </div>
            </details>
          ))}
          <a href={href('bulk')} onClick={() => setDrawer(false)} className="flex min-h-12 items-center border-b border-line font-bold">Bulk / B2B</a>
          <a href={href('track')} onClick={() => setDrawer(false)} className="flex min-h-12 items-center border-b border-line font-bold">Track your order</a>
          <a href={CONTACT.services} target="_blank" rel="noreferrer" className="flex min-h-12 items-center border-b border-line font-bold">Events, photo & live streaming ↗</a>
        </nav>
        <div className="grid gap-2 p-4">
          <button type="button" className="btn btn-plum" onClick={() => { setDrawer(false); onLogin(); }}>
            <Icon name="user" size={18} /> Login / Sign up
          </button>
          <a href={wa('Hi The Roots!')} target="_blank" rel="noreferrer" className="btn btn-line">
            <Icon name="whatsapp" size={18} /> WhatsApp {CONTACT.phoneLabel}
          </a>
        </div>
      </aside>
    </header>
  );
}

