import { site } from '../data/anniversary';

/** True when ambient motion is allowed: the site switch is on and the visitor has not asked for reduced motion. */
export function motionOK(): boolean {
  if (!site.motion || typeof window === 'undefined') return false;
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
