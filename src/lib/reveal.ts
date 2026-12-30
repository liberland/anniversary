import { useEffect } from 'react';
import { motionOK } from './motion';

/**
 * Fades in every element with the class "rv" when it scrolls into view. Called once, by App.
 *
 * Progressive enhancement: the elements are hidden only once ".lla" gets the class "io" below (see
 * anniversary.css). Without JavaScript, or with reduced motion, everything is simply visible.
 */
export function useScrollReveal() {
  useEffect(() => {
    if (!motionOK() || !('IntersectionObserver' in window)) return;
    const root = document.querySelector('.lla');
    if (!root) return;

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        // Each element appears once; scrolling back does not hide it again.
        entry.target.classList.add('in');
        observer.unobserve(entry.target);
      }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

    for (const element of root.querySelectorAll('.rv')) {
      // What is already on the screen must not disappear and come back.
      if (element.getBoundingClientRect().top < window.innerHeight) element.classList.add('in');
      else observer.observe(element);
    }

    // Last, because this is what hides the elements without "in".
    root.classList.add('io');
    return () => observer.disconnect();
  }, []);
}
