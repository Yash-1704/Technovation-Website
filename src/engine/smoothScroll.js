import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { isLowEndDevice } from '../utils/device';

gsap.registerPlugin(ScrollTrigger);

/**
 * Initializes Lenis smooth scrolling on desktop fine-pointer devices.
 * Mobile, touch, and low-end devices use native hardware momentum scrolling for zero jitter.
 */
export function initSmoothScroll() {
  const isTouchPrimary =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(pointer: coarse)').matches;

  if (isTouchPrimary || isLowEndDevice()) {
    return null;
  }

  const lenis = new Lenis({
    autoRaf: false,
    lerp: 0.085,
    smoothWheel: true,
    syncTouch: false,
  });

  lenis.on('scroll', ScrollTrigger.update);

  const onTick = (time) => lenis.raf(time * 1000);
  gsap.ticker.add(onTick);
  gsap.ticker.lagSmoothing(500, 33);

  return lenis;
}
