import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export const initScrollAnimations = (lenisInstance) => {
  let tickerCallback = null;
  let scrollVelocityCallback = null;

  // 1. Synchronize Lenis with GSAP ScrollTrigger (Desktop only)
  if (lenisInstance) {
    lenisInstance.on('scroll', ScrollTrigger.update);

    tickerCallback = (time) => {
      lenisInstance.raf(time * 1000);
    };
    gsap.ticker.add(tickerCallback);
    gsap.ticker.lagSmoothing(500, 33);

    scrollVelocityCallback = ({ velocity }) => {
      const clampedSkew = Math.max(-1.5, Math.min(1.5, velocity * 0.02));
      gsap.to('.velocity-skew', {
        skewY: clampedSkew,
        duration: 0.25,
        ease: 'power2.out',
        overwrite: 'auto'
      });
    };
    lenisInstance.on('scroll', scrollVelocityCallback);
  } else {
    // Mobile: Native 120Hz momentum scrolling with zero lag
    gsap.ticker.lagSmoothing(500, 33);
  }

  // 2. Parallax elements with data-speed
  const parallaxItems = document.querySelectorAll('[data-speed]');
  parallaxItems.forEach((item) => {
    const speed = parseFloat(item.getAttribute('data-speed')) || 0.15;
    gsap.to(item, {
      y: () => -80 * speed,
      ease: 'none',
      scrollTrigger: {
        trigger: item,
        start: 'top bottom',
        end: 'bottom top',
        scrub: true
      }
    });
  });

  // 3. Force ScrollTrigger refresh once DOM, images, and fonts are ready
  const refreshTimer1 = setTimeout(() => ScrollTrigger.refresh(), 300);
  const refreshTimer2 = setTimeout(() => ScrollTrigger.refresh(), 800);

  return () => {
    clearTimeout(refreshTimer1);
    clearTimeout(refreshTimer2);
    if (tickerCallback) {
      gsap.ticker.remove(tickerCallback);
    }
    if (lenisInstance && scrollVelocityCallback) {
      lenisInstance.off('scroll', scrollVelocityCallback);
    }
    ScrollTrigger.getAll().forEach((t) => t.kill());
  };
};
