/* Luma embedded checkout — the official script, loaded once, only when tickets are live.
   Docs: https://help.luma.com/p/embed-luma-on-your-website
   The script binds `onclick` on every [data-luma-action="checkout"] element and opens Luma's checkout overlay
   (an iframe on luma.com; payment by Stripe inside Luma). If the script is blocked or fails, the buttons stay
   plain links to the Luma event page, so visitors are never stuck. */
import { useEffect, useState } from 'react';

const SRC = 'https://embed.lu.ma/checkout-button.js';
/** Luma's script finds its own origin through this exact id. */
const ID = 'luma-checkout';

type LumaWindow = Window & { luma?: { initCheckout?: () => void } };
export type LumaState = 'idle' | 'loading' | 'ready' | 'failed';

// Shared by all buttons, because the script is loaded only once for the whole page. Every button on the page
// listens, so that all of them change together when loading fails.
let state: LumaState = 'idle';
const listeners = new Set<(newState: LumaState) => void>();
const setState = (newState: LumaState) => { state = newState; listeners.forEach((listener) => listener(newState)); };

/** How long to wait for the script before giving up, in milliseconds. */
const LOAD_TIMEOUT = 10000;

/** Re-bind checkout buttons rendered after the script loaded. */
export function bindCheckout() {
  (window as LumaWindow).luma?.initCheckout?.();
}

/** Loads the script. Only the first call does anything. */
function load() {
  if (state !== 'idle' || typeof document === 'undefined') return;
  setState('loading');
  if (document.getElementById(ID)) { setState('ready'); return; }
  const script = document.createElement('script');
  script.id = ID;
  script.src = SRC;
  script.async = true;
  script.onload = () => {
    // It can load and still not offer what we need, for example after a change on Luma's side.
    if ((window as LumaWindow).luma?.initCheckout) { bindCheckout(); setState('ready'); }
    else setState('failed');
  };
  script.onerror = () => setState('failed');
  document.head.appendChild(script);
  // A blocked script (privacy extensions) sometimes neither loads nor errors.
  window.setTimeout(() => { if (state === 'loading') setState('failed'); }, LOAD_TIMEOUT);
  enhanceOverlay();
}

/** Escape closes Luma's overlay (the script itself only closes on click) and focus returns to the button. */
function enhanceOverlay() {
  let opener: HTMLElement | null = null;
  document.addEventListener('click', (clickEvent) => {
    const button = (clickEvent.target as HTMLElement | null)?.closest<HTMLElement>('[data-luma-action="checkout"]');
    if (button) opener = button;
  }, true); // true: before Luma's own handler, which may stop the event
  document.addEventListener('keydown', (keyEvent) => {
    if (keyEvent.key !== 'Escape') return;
    const overlay = document.querySelector('.luma-checkout--overlay');
    if (!overlay) return;
    overlay.remove();
    opener?.focus();
  });
}

/** Loads the checkout script when `enabled`, and reports its state. Call it from every checkout button. */
export function useLumaCheckout(enabled: boolean) {
  const [current, setCurrent] = useState<LumaState>(state);
  useEffect(() => {
    if (!enabled) return;
    listeners.add(setCurrent);
    load();
    setCurrent(state); // it may have changed before this button started to listen
    // Bind buttons that mounted after the script was ready (e.g. the sticky bar).
    if (state === 'ready') requestAnimationFrame(bindCheckout);
    return () => { listeners.delete(setCurrent); };
  }, [enabled]);
  return current;
}
