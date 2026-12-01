import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Flip } from 'gsap/Flip';
import { useGSAP } from '@gsap/react';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, Flip, useGSAP);
export { gsap, ScrollTrigger, Flip, useGSAP };

ScrollTrigger.config({ ignoreMobileResize: true });

const KEY = 'roots-store-motion';
export const motionOff = () => document.documentElement.classList.contains('motion-off');
export const isTouch = () => document.documentElement.classList.contains('touch');
export function setMotion(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    // storage blocked: lasts until reload
  }
  location.reload();
}

let lenis: Lenis | null = null;
export const getLenis = () => lenis;
export function startSmoothScroll() {
  if (lenis || motionOff()) return () => {};
  lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.95, syncTouch: false });
  (window as unknown as { __lenis: Lenis }).__lenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  const tick = (t: number) => lenis?.raf(t * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  return () => {
    gsap.ticker.remove(tick);
    lenis?.destroy();
    lenis = null;
  };
}

export function scrollTop(immediate = true) {
  if (lenis) lenis.scrollTo(0, { immediate, force: true });
  else window.scrollTo(0, 0);
}

/**
 * Scroll reveals for anything marked up in a page:
 * [data-rise] lifts and fades in, [data-words] reveals word by word, [data-clip] wipes images open.
 */
export function reveal(scope: Element | null) {
  if (!scope || motionOff()) return;
  scope.querySelectorAll<HTMLElement>('[data-rise]').forEach((el) => {
    gsap.fromTo(el, { y: 34, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, ease: 'power3.out', delay: Number(el.dataset.rise || 0), scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
  });
  scope.querySelectorAll<HTMLElement>('[data-words]').forEach((el) => {
    const words = el.querySelectorAll('.w > span');
    gsap.fromTo(words, { yPercent: 110 }, { yPercent: 0, duration: 1, ease: 'expo.out', stagger: 0.045, scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
  });
  scope.querySelectorAll<HTMLElement>('[data-clip]').forEach((el) => {
    const im = el.querySelector('img');
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    tl.fromTo(el, { clipPath: 'inset(0% 0% 100% 0% round 14px)' }, { clipPath: 'inset(0% 0% 0% 0% round 14px)', duration: 1.1, ease: 'expo.inOut' });
    if (im) tl.fromTo(im, { scale: 1.25 }, { scale: 1, duration: 1.4, ease: 'expo.out' }, 0.1);
  });
  scope.querySelectorAll<HTMLElement>('[data-stagger]').forEach((el) => {
    gsap.fromTo(el.children, { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8, ease: 'power3.out', stagger: 0.07, scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
  });
}

/** Buttons drift toward the pointer a little (fine pointers only). */
export function magnetic(scope: Element | null) {
  if (!scope || motionOff() || isTouch()) return () => {};
  const offs: (() => void)[] = [];
  scope.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'elastic.out(1, 0.5)' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'elastic.out(1, 0.5)' });
    const move = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      xTo((e.clientX - b.left - b.width / 2) * 0.25);
      yTo((e.clientY - b.top - b.height / 2) * 0.35);
    };
    const leave = () => {
      xTo(0);
      yTo(0);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    offs.push(() => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
    });
  });
  return () => offs.forEach((o) => o());
}

/** Count a number element from its old value to a new one (prices). */
export function rollNumber(el: HTMLElement | null, from: number, to: number, fmt: (n: number) => string) {
  if (!el) return;
  if (motionOff()) {
    el.textContent = fmt(to);
    return;
  }
  const o = { v: from };
  gsap.to(o, { v: to, duration: 0.6, ease: 'power3.out', onUpdate: () => (el.textContent = fmt(o.v)) });
}
