import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { PRODUCTS, CATEGORIES, inr, fromPrice, wa, units, LOGO_INK } from '../data/catalog';
import { href, configQuery, type Config } from '../lib/router';
import { useCart } from '../lib/cart';
import { gsap, getLenis, motionOff } from '../lib/motion';
import Icon from './Icon';

/** Shared shell: dimmed page, focus trap, Esc to close, smooth scroll paused while open. */
function Layer({ open, onClose, children, side = 'center', label }: { open: boolean; onClose: () => void; children: ReactNode; side?: 'center' | 'right' | 'top'; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const opener = useRef<Element | null>(null);
  useEffect(() => {
    if (!open) return;
    opener.current = document.activeElement;
    getLenis()?.stop();
    // lock the page on <html>, so the sticky header keeps its place behind the layer
    document.documentElement.style.overflow = 'hidden';
    const b = box.current;
    if (b && !motionOff()) {
      if (side === 'right') gsap.fromTo(b, { xPercent: 100 }, { xPercent: 0, duration: 0.55, ease: 'expo.out' });
      else if (side === 'top') gsap.fromTo(b, { yPercent: -30, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.5, ease: 'expo.out' });
      else gsap.fromTo(b, { y: 40, scale: 0.96, autoAlpha: 0 }, { y: 0, scale: 1, autoAlpha: 1, duration: 0.5, ease: 'expo.out' });
      gsap.fromTo(b.querySelectorAll('[data-in]'), { y: 16, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.45, stagger: 0.05, delay: 0.12, ease: 'power3.out' });
    }
    setTimeout(() => b?.querySelector<HTMLElement>('input, button, a')?.focus(), 60);
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key !== 'Tab' || !b) return;
      const f = b.querySelectorAll<HTMLElement>('a, button, input, select, textarea');
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) {
        e.preventDefault();
        f[f.length - 1].focus();
      } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) {
        e.preventDefault();
        f[0].focus();
      }
    };
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('keydown', key);
      getLenis()?.start();
      document.documentElement.style.overflow = '';
      (opener.current as HTMLElement | null)?.focus?.();
    };
  }, [open, onClose, side]);
  if (!open) return null;
  const pos = side === 'right' ? 'justify-end' : side === 'top' ? 'items-start justify-center pt-4 sm:pt-16' : 'items-center justify-center p-4';
  return (
    <div className={`fixed inset-0 z-[90] flex ${pos}`} role="dialog" aria-modal="true" aria-label={label}>
      <div className="absolute inset-0 bg-night/55 backdrop-blur-[2px]" onClick={onClose} />
      <div ref={box} className={`relative ${side === 'right' ? 'h-full w-full max-w-md' : side === 'top' ? 'w-full max-w-2xl px-3 sm:px-0' : 'w-full max-w-lg'}`}>
        {children}
      </div>
    </div>
  );
}

export function CartDrawer() {
  const cart = useCart();
  const close = () => cart.setOpen(false);
  const gst = cart.total - cart.total / 1.18;
  return (
    <Layer open={cart.open} onClose={close} side="right" label="Your cart">
      <div className="flex h-full flex-col bg-paper">
        <div className="flex items-center justify-between bg-night px-5 py-4 text-oat">
          <p className="text-lg font-bold">Your cart ({cart.count})</p>
          <button type="button" onClick={close} className="grid h-11 w-11 place-items-center" aria-label="Close cart"><Icon name="close" /></button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4" data-lenis-prevent>
          {cart.items.length === 0 ? (
            <div data-in className="grid place-items-center gap-3 py-16 text-center">
              <span className="grid h-16 w-16 place-items-center rounded-full bg-tile text-plum2"><Icon name="cart" size={28} /></span>
              <p className="font-bold">Your cart is empty</p>
              <p className="text-sm text-ink/60">Pick a product, choose your options and upload your design.</p>
              <a href={href('')} onClick={close} className="btn btn-plum mt-2">Browse products</a>
            </div>
          ) : (
            <ul className="grid gap-3">
              {cart.items.map((i) => (
                <li data-in key={i.key} className="flex gap-3 rounded-2xl border border-line bg-white p-3">
                  <img src={i.image} alt="" className="h-20 w-20 shrink-0 rounded-xl bg-tile object-contain" />
                  <div className="min-w-0 flex-1">
                    <p className="font-bold leading-tight">{i.name}</p>
                    <p className="mt-0.5 text-[13px] text-ink/60">{i.summary}</p>
                    {i.file ? (
                      <p className="mt-0.5 truncate text-[12px] text-moss">Artwork: {i.file}</p>
                    ) : (
                      <p className="mt-0.5 text-[12px] text-clay2">
                        Artwork needed ·{' '}
                        <a href={href(`upload/${i.productId}?${i.config ?? ''}&item=${i.key}`)} onClick={close} className="font-semibold underline">upload now</a> or we'll design it with you
                      </p>
                    )}
                    <div className="mt-1 flex items-center justify-between">
                      <span className="font-bold">{inr(i.total, 2)}</span>
                      <button type="button" onClick={() => cart.remove(i.key)} className="min-h-9 px-1 text-[13px] text-ink/55 underline hover:text-clay">Remove</button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
        {cart.items.length > 0 && (
          <div className="border-t border-line bg-white px-5 py-4">
            <div className="flex justify-between text-sm text-ink/60"><span>Includes GST (18%)</span><span>{inr(gst, 2)}</span></div>
            <div className="mt-1 flex justify-between text-lg font-bold"><span>Total</span><span>{inr(cart.total, 2)}</span></div>
            <a href={href('checkout')} onClick={close} className="btn btn-clay mt-3 w-full">Checkout <Icon name="arrow" size={18} /></a>
            <p className="mt-2 text-center text-[12px] text-ink/50">Sample prices for this demo. Proof sent before printing.</p>
          </div>
        )}
      </div>
    </Layer>
  );
}

export function LoginModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [step, setStep] = useState<'email' | 'code' | 'done'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  useEffect(() => {
    if (open) {
      setStep('email');
      setCode('');
      setErr('');
    }
  }, [open]);
  const sendCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr('Enter a valid email address.');
    setErr('');
    setStep('code');
  };
  const verify = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(code)) return setErr('Enter the 6-digit code.');
    setErr('');
    setStep('done');
  };
  return (
    <Layer open={open} onClose={onClose} label="Log in or sign up">
      <div className="overflow-hidden rounded-3xl bg-paper shadow-2xl">
        <div className="hero-grad flex items-center justify-between px-6 py-5 text-oat">
          <div>
            <p className="text-xl font-bold">Log in or sign up</p>
            <p className="text-sm text-oat/70">No password needed</p>
          </div>
          <button type="button" onClick={onClose} className="grid h-11 w-11 place-items-center" aria-label="Close"><Icon name="close" /></button>
        </div>
        <div className="grid gap-4 px-6 py-6">
          {step === 'email' && (
            <form onSubmit={sendCode} className="grid gap-3" noValidate>
              <label data-in className="grid gap-1.5 text-sm font-semibold">
                Email
                <input id="login-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="min-h-12 rounded-xl border border-line bg-white px-4 text-base font-normal outline-none focus:border-plum2" />
              </label>
              {err && <p className="text-sm text-clay2">{err}</p>}
              <button data-in type="submit" className="btn btn-plum">Email me a login code</button>
              <div data-in className="flex items-center gap-3 text-xs text-ink/45"><span className="h-px flex-1 bg-line" />OR<span className="h-px flex-1 bg-line" /></div>
              <button data-in type="button" onClick={() => setStep('done')} className="btn btn-line">
                <span className="grid h-5 w-5 place-items-center rounded-full bg-white text-[13px] font-black text-[#4285f4] ring-1 ring-line">G</span> Continue with Google
              </button>
            </form>
          )}
          {step === 'code' && (
            <form onSubmit={verify} className="grid gap-3" noValidate>
              <p data-in className="text-sm">We've sent a 6-digit code to <strong>{email}</strong>.</p>
              <label data-in className="grid gap-1.5 text-sm font-semibold">
                Login code
                <input id="login-code" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} placeholder="••••••" className="min-h-12 rounded-xl border border-line bg-white px-4 text-center text-2xl font-bold tracking-[0.5em] outline-none focus:border-plum2" />
              </label>
              {err && <p className="text-sm text-clay2">{err}</p>}
              <button data-in type="submit" className="btn btn-plum">Log in</button>
              <p data-in className="text-center text-[12px] text-ink/50">Demo: no email is sent. Type any 6 digits.</p>
            </form>
          )}
          {step === 'done' && (
            <div className="grid place-items-center gap-3 py-4 text-center">
              <span data-in className="grid h-14 w-14 place-items-center rounded-full bg-moss text-white"><Icon name="check" size={28} /></span>
              <p data-in className="text-lg font-bold">You're logged in</p>
              <p data-in className="text-sm text-ink/60">Your orders, files and reorders will appear here. (Demo account.)</p>
              <button data-in type="button" onClick={onClose} className="btn btn-plum">Continue shopping</button>
            </div>
          )}
        </div>
      </div>
    </Layer>
  );
}

export function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState('');
  useEffect(() => {
    if (open) setQ('');
  }, [open]);
  const res = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return PRODUCTS.filter((p) => p.tabs?.includes('best')).slice(0, 6);
    return PRODUCTS.filter((p) => (p.name + ' ' + p.tagline + ' ' + p.uses.join(' ')).toLowerCase().includes(s)).slice(0, 8);
  }, [q]);
  const cats = CATEGORIES.filter((c) => !q || c.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <Layer open={open} onClose={onClose} side="top" label="Search products">
      <div className="overflow-hidden rounded-3xl bg-paper shadow-2xl">
        <div className="flex items-center gap-3 border-b border-line bg-white px-5">
          <Icon name="search" className="text-ink/50" />
          <input id="site-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search stickers, invitations, ID cards…" className="min-h-16 flex-1 bg-transparent text-lg outline-none focus-visible:outline-none" />
          <button type="button" onClick={onClose} className="label rounded-md border border-line px-2 py-1 text-ink/60">Esc</button>
        </div>
        <div className="max-h-[65svh] overflow-y-auto p-5" data-lenis-prevent>
          {cats.length > 0 && (
            <div data-in className="mb-4 flex flex-wrap gap-2">
              {cats.map((c) => (
                <a key={c.id} href={href(`category/${c.id}`)} onClick={onClose} className="rounded-full bg-tile px-3 py-1.5 text-[13px] font-semibold hover:bg-oat">{c.name}</a>
              ))}
            </div>
          )}
          <p data-in className="label mb-2 text-ink/50">{q ? `Products matching "${q}"` : 'Popular products'}</p>
          {res.length === 0 ? (
            <p className="py-6 text-center text-ink/60">Nothing found. <a className="font-bold text-clay underline" href={wa(`Hi The Roots, can you print: ${q}?`)} target="_blank" rel="noreferrer">Ask us on WhatsApp</a></p>
          ) : (
            <ul className="grid gap-2 sm:grid-cols-2">
              {res.map((p) => (
                <li data-in key={p.id}>
                  <a href={href(`product/${p.id}`)} onClick={onClose} className="flex items-center gap-3 rounded-2xl p-2 hover:bg-tile">
                    <img src={p.images[0]} alt="" className="h-14 w-14 rounded-xl bg-tile object-contain" />
                    <span>
                      <span className="block font-bold leading-tight">{p.name}</span>
                      <span className="text-[13px] text-ink/55">{units(p.moq, p.unit)} from {inr(fromPrice(p))}*</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Layer>
  );
}

export function StartModal({ open, onClose, productId, productName, config, summary }: { open: boolean; onClose: () => void; productId: string; productName: string; config: Config; summary: string }) {
  const paths = [
    { icon: 'upload', t: 'Upload your design', d: 'Already have artwork? Upload a PDF, PNG or JPG.', href: href(`upload/${productId}?${configQuery(config)}`), ext: false },
    { icon: 'brush', t: 'Design with The Roots', d: 'Our designers create it with you on WhatsApp. We send a proof before printing.', href: wa(`Hi The Roots, I'd like you to design my ${productName} (${summary}).`), ext: true },
    { icon: 'grid', t: 'Start from a template', d: 'Pick a ready-made layout and we personalise it. Template library coming soon.', href: wa(`Hi The Roots, can I see templates for ${productName} (${summary})?`), ext: true },
  ];
  return (
    <Layer open={open} onClose={onClose} label="How do you want to start?">
      <div className="overflow-hidden rounded-3xl bg-paper shadow-2xl">
        <div className="flex items-center justify-between border-b border-line bg-white px-6 py-4">
          <div>
            <p className="label text-clay">{productName} · {summary}</p>
            <p className="text-xl font-bold">How do you want to start?</p>
          </div>
          <button type="button" onClick={onClose} className="grid h-11 w-11 place-items-center" aria-label="Close"><Icon name="close" /></button>
        </div>
        <div className="grid gap-3 p-5">
          {paths.map((p) => (
            <a data-in key={p.t} href={p.href} target={p.ext ? '_blank' : undefined} rel={p.ext ? 'noreferrer' : undefined} onClick={onClose} className="group flex items-center gap-4 rounded-2xl border border-line bg-white p-4 transition-all hover:-translate-y-0.5 hover:border-plum2 hover:shadow-lg">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-tile text-plum2 transition-colors group-hover:bg-plum group-hover:text-oat"><Icon name={p.icon} /></span>
              <span className="flex-1">
                <span className="block font-bold">{p.t}</span>
                <span className="text-[13px] text-ink/60">{p.d}</span>
              </span>
              <Icon name="chevron" className="text-ink/40 transition-transform group-hover:translate-x-1" />
            </a>
          ))}
        </div>
      </div>
    </Layer>
  );
}

/** Page change: a plum curtain with the mark sweeps across, the route swaps underneath. */
export function curtain(swap: () => void) {
  if (motionOff()) {
    swap();
    return;
  }
  const el = document.createElement('div');
  el.className = 'jump-cover';
  el.innerHTML = `<div style="position:absolute;inset:0;background:linear-gradient(120deg,#3d2945,#5c3e36)"></div><img src="${LOGO_INK.replace('logo-ink', 'logo-light')}" alt="" style="position:absolute;left:50%;top:50%;width:min(40vw,220px);transform:translate(-50%,-50%);opacity:.9">`;
  document.body.appendChild(el);
  gsap
    .timeline({ onComplete: () => el.remove() })
    .fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.45, ease: 'expo.in' })
    .call(swap)
    .to(el, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.6, ease: 'expo.out', delay: 0.08 });
}

export function SideTab({ hidden }: { hidden?: boolean }) {
  if (hidden) return null;
  return (
    <a
      href={wa('Hi The Roots, could I get a quote?')}
      target="_blank"
      rel="noreferrer"
      className="group fixed right-0 top-1/2 z-40 hidden -translate-y-1/2 items-center gap-2 rounded-l-xl bg-clay px-2 py-3 text-[12px] font-bold uppercase tracking-wider text-white shadow-lg transition-colors hover:bg-plum sm:flex"
      style={{ writingMode: 'vertical-rl' }}
    >
      <Icon name="whatsapp" size={18} />
      <span className="hidden group-hover:inline group-focus-visible:inline">Get a quote</span>
      <span className="sr-only">Get a quote on WhatsApp</span>
    </a>
  );
}
