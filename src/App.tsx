import { useCallback, useEffect, useRef, useState } from 'react';
import Loader from './components/Loader';
import Header from './components/Header';
import { Footer } from './components/Bits';
import { CartDrawer, LoginModal, SearchOverlay, SideTab, curtain } from './components/Overlays';
import Home from './pages/Home';
import Product from './pages/Product';
import { Bulk, Category, Checkout, Track, Upload } from './pages/Pages';
import { CartProvider } from './lib/cart';
import { parse, type Route } from './lib/router';
import { ScrollTrigger, getLenis, scrollTop, startSmoothScroll } from './lib/motion';
import { byId } from './data/catalog';

const same = (a: Route, b: Route) => a.name === b.name && a.id === b.id && JSON.stringify(a.query) === JSON.stringify(b.query);

export default function App() {
  const [loading, setLoading] = useState(true);
  const [route, setRoute] = useState<Route>(() => parse(location.hash));
  const [login, setLogin] = useState(false);
  const [search, setSearch] = useState(false);

  useEffect(() => {
    const stop = startSmoothScroll();
    getLenis()?.stop();
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
    document.fonts.ready.then(() => ScrollTrigger.refresh());
    return stop;
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('is-loading', loading);
    document.body.style.overflow = loading ? 'hidden' : '';
    if (!loading) {
      getLenis()?.start();
      ScrollTrigger.refresh();
    }
  }, [loading]);

  // route changes sweep a plum curtain across, then swap the page underneath
  const current = useRef(route);
  useEffect(() => {
    const on = () => {
      if (!location.hash.startsWith('#/') && location.hash.length > 1 && location.hash !== '#') return;
      const next = parse(location.hash);
      if (same(current.current, next)) return;
      current.current = next;
      curtain(() => {
        setRoute(next);
        scrollTop();
        requestAnimationFrame(() => requestAnimationFrame(() => ScrollTrigger.refresh()));
      });
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  // in-page anchors (#shop) glide with the smooth scroll instead of jumping
  useEffect(() => {
    const click = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.('a[href^="#"]');
      const h = a?.getAttribute('href');
      if (!h || h.startsWith('#/') || h === '#') return;
      const el = document.querySelector(h);
      if (!el) return;
      e.preventDefault();
      const y = el.getBoundingClientRect().top + window.scrollY - 70;
      const l = getLenis();
      if (l) l.scrollTo(y, { duration: 1.4 });
      else window.scrollTo({ top: y, behavior: 'smooth' });
    };
    document.addEventListener('click', click);
    return () => document.removeEventListener('click', click);
  }, []);

  // page titles per route
  useEffect(() => {
    const p = route.id ? byId(route.id) : undefined;
    const t = route.name === 'product' && p ? `${p.name} — The Roots Print Store` : route.name === 'home' ? 'The Roots Print Store — Custom printing in Shillong' : `${route.name[0].toUpperCase()}${route.name.slice(1)} — The Roots Print Store`;
    document.title = t;
  }, [route]);

  const done = useCallback(() => setLoading(false), []);
  const openSearch = useCallback(() => setSearch(true), []);

  let page;
  if (route.name === 'product' && route.id && byId(route.id)) page = <Product id={route.id} query={route.query} />;
  else if (route.name === 'category' && route.id) page = <Category id={route.id} query={route.query} />;
  else if (route.name === 'upload' && route.id) page = <Upload id={route.id} query={route.query} />;
  else if (route.name === 'checkout') page = <Checkout />;
  else if (route.name === 'track') page = <Track id={route.id} />;
  else if (route.name === 'bulk') page = <Bulk />;
  else page = <Home onSearch={openSearch} />;

  return (
    <CartProvider>
      {loading && <Loader onDone={done} />}
      <a href="#main" className="sr-only z-[100] rounded-lg bg-night px-4 py-3 text-oat focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Skip to content</a>
      <div className="relative z-[51] bg-night px-4 py-1.5 text-center text-[11.5px] font-medium tracking-wide text-oat/70">
        Concept store for The Roots · sample prices · no real payments
      </div>
      <Header onLogin={() => setLogin(true)} onSearch={openSearch} overlay={route.name === 'home'} />
      <main id="main" key={`${route.name}-${route.id ?? ''}-${JSON.stringify(route.query)}`}>{page}</main>
      <Footer />
      <SideTab hidden={['product', 'upload', 'checkout'].includes(route.name)} />
      <CartDrawer />
      <LoginModal open={login} onClose={() => setLogin(false)} />
      <SearchOverlay open={search} onClose={() => setSearch(false)} />
    </CartProvider>
  );
}
