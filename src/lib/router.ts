import { useEffect, useState } from 'react';

/** Tiny hash router, so the static build works on GitHub Pages: #/product/round-stickers */
export type Route = { name: 'home' | 'category' | 'product' | 'upload' | 'checkout' | 'track' | 'bulk'; id?: string };

export function parse(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const [name, id] = parts;
  if (name === 'category' && id) return { name: 'category', id };
  if (name === 'product' && id) return { name: 'product', id };
  if (name === 'upload' && id) return { name: 'upload', id };
  if (name === 'checkout') return { name: 'checkout' };
  if (name === 'track') return { name: 'track', id };
  if (name === 'bulk') return { name: 'bulk' };
  return { name: 'home' };
}

export const href = (path: string) => `#/${path}`;

export function useRoute() {
  const [route, setRoute] = useState<Route>(() => parse(location.hash));
  useEffect(() => {
    const on = () => setRoute(parse(location.hash));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}
