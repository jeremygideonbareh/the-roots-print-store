import { useEffect, useState } from 'react';

/** Tiny hash router, so the static build works on GitHub Pages: #/product/round-stickers?s=1 */
export type Route = { name: 'home' | 'category' | 'product' | 'upload' | 'checkout' | 'track' | 'bulk'; id?: string; query: Record<string, string> };

export function parse(hash: string): Route {
  const [path, qs = ''] = hash.replace(/^#\/?/, '').split('?');
  const query = Object.fromEntries(new URLSearchParams(qs));
  const [name, id] = path.split('/').filter(Boolean);
  if (name === 'category' && id) return { name: 'category', id, query };
  if (name === 'product' && id) return { name: 'product', id, query };
  if (name === 'upload' && id) return { name: 'upload', id, query };
  if (name === 'checkout') return { name: 'checkout', query };
  if (name === 'track') return { name: 'track', id, query };
  if (name === 'bulk') return { name: 'bulk', query };
  return { name: 'home', query };
}

export const href = (path: string) => `#/${path}`;

/** Product configuration carried in the URL: size, material, finish, quantity index. */
export type Config = { s: number; m: number; f: number; q: number };
export const configQuery = (c: Config) => `s=${c.s}&m=${c.m}&f=${c.f}&q=${c.q}`;
export function readConfig(q: Record<string, string>, maxQ: number): Config {
  const n = (k: string, d: number) => (q[k] !== undefined && !Number.isNaN(Number(q[k])) ? Number(q[k]) : d);
  return { s: n('s', 0), m: n('m', 0), f: n('f', 0), q: Math.min(n('q', Math.min(2, maxQ)), maxQ) };
}

export function useRoute() {
  const [route, setRoute] = useState<Route>(() => parse(location.hash));
  useEffect(() => {
    const on = () => setRoute(parse(location.hash));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}
