import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { gsap, motionOff } from './motion';

export type CartItem = {
  key: string;
  productId: string;
  name: string;
  image: string;
  summary: string; // "2" (5 cm) · Vinyl · 100 pcs"
  qty: number;
  total: number; // incl. GST
  file?: string;
  config?: string; // s=&m=&f=&q= for the upload page
};

type Cart = {
  items: CartItem[];
  add: (item: Omit<CartItem, 'key'>, from?: HTMLElement | null) => void;
  remove: (key: string) => void;
  update: (key: string, patch: Partial<CartItem>) => void;
  clear: () => void;
  open: boolean;
  setOpen: (v: boolean) => void;
  count: number;
  total: number;
};

const Ctx = createContext<Cart | null>(null);
const KEY = 'roots-store-cart';

/** The product picture lifts off the page and arcs into the cart button. */
function flyToCart(from: HTMLElement | null | undefined, src: string) {
  const target = document.querySelector<HTMLElement>('[data-cart-btn]');
  if (!from || !target || motionOff()) return Promise.resolve();
  const a = from.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  const ghost = document.createElement('img');
  ghost.src = src;
  Object.assign(ghost.style, { position: 'fixed', left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px`, objectFit: 'contain', zIndex: '120', pointerEvents: 'none', borderRadius: '16px' });
  document.body.appendChild(ghost);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  return new Promise<void>((done) => {
    gsap
      .timeline({ onComplete: () => { ghost.remove(); done(); } })
      .to(ghost, { scale: 0.55, duration: 0.25, ease: 'power2.out' })
      .to(ghost, { x: dx, duration: 0.75, ease: 'power2.inOut' }, 0.15)
      .to(ghost, { y: dy, duration: 0.75, ease: 'back.in(1.4)' }, 0.15)
      .to(ghost, { scale: 0.08, autoAlpha: 0.4, duration: 0.75, ease: 'power3.in' }, 0.15)
      .fromTo(target, { scale: 1 }, { scale: 1.25, duration: 0.18, yoyo: true, repeat: 1, ease: 'power2.out' }, 0.85);
  });
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(KEY) || '[]');
    } catch {
      return [];
    }
  });
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {
      // storage blocked: cart lasts for this visit only
    }
  }, [items]);

  const add = useCallback((item: Omit<CartItem, 'key'>, from?: HTMLElement | null) => {
    flyToCart(from, item.image).then(() => {
      setItems((cur) => [...cur, { ...item, key: `${item.productId}-${Date.now()}` }]);
      setOpen(true);
    });
  }, []);
  const remove = useCallback((key: string) => setItems((cur) => cur.filter((i) => i.key !== key)), []);
  const update = useCallback((key: string, patch: Partial<CartItem>) => {
    setItems((cur) => cur.map((i) => (i.key === key ? { ...i, ...patch } : i)));
    setOpen(true);
  }, []);
  const clear = useCallback(() => setItems([]), []);

  const value = useMemo(
    () => ({ items, add, remove, update, clear, open, setOpen, count: items.length, total: items.reduce((s, i) => s + i.total, 0) }),
    [items, add, remove, update, clear, open],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useCart outside CartProvider');
  return c;
}
