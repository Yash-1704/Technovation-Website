import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { isLowEndDevice } from '../utils/device';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ limitCallbacks: true, ignoreMobileResize: true });

let activeInstance = null;
let activeTick = null;

/**
 * Initializes Lenis smooth scrolling on desktop fine-pointer devices.
 * Mobile, touch, and low-end devices use native hardware momentum scrolling for zero jitter.
 */
export function initSmoothScroll() {
  if (activeInstance) return activeInstance;

  const isTouchPrimary =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(pointer: coarse)').matches;

  if (isTouchPrimary || isLowEndDevice() || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return null;
  }

  const lenis = new Lenis({
    autoRaf: false,
    lerp: 0.1,
    wheelMultiplier: 1,
    touchMultiplier: 1,
    autoResize: true,
    smoothWheel: true,
    virtualScroll: ({ event }) => !event.defaultPrevented,
    syncTouch: false,
  });

  lenis.on('scroll', ScrollTrigger.update);

  const onTick = (time) => {
    if (typeof document !== 'undefined' && document.hidden) return;
    lenis.raf(time * 1000);
  };
  gsap.ticker.add(onTick);
  gsap.ticker.lagSmoothing(500, 33);

  activeInstance = lenis;
  activeTick = onTick;

  return lenis;
}

export function destroySmoothScroll() {
  if (activeTick) {
    gsap.ticker.remove(activeTick);
    activeTick = null;
  }
  if (activeInstance) {
    activeInstance.off('scroll', ScrollTrigger.update);
    activeInstance.destroy();
    activeInstance = null;
  }
}
