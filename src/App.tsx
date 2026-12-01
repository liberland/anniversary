import { useEffect } from 'react';
import { site } from './data/anniversary';
import { motionOK } from './lib/motion';
import { Ticker } from './components/Ticker';
import { About } from './components/About';
import { Ark } from './components/Ark';
import { Celebration } from './components/Celebration';
import { Footer } from './components/Footer';
import { Gala } from './components/Gala';
import { Hero } from './components/Hero';
import { History } from './components/History';
import { Nav } from './components/Nav';
import { People } from './components/People';
import { Programme } from './components/Programme';
import { Register } from './components/Register';
import { StickyTickets } from './components/StickyTickets';
import { Tickets } from './components/Tickets';
import { Visit } from './components/Visit';

export function App() {
  // Scroll reveals: progressive enhancement. Without JavaScript, or with reduced motion, everything is simply visible.
  useEffect(() => {
    if (!motionOK() || !('IntersectionObserver' in window)) return;
    const root = document.querySelector('.lla');
    if (!root) return;
    const els = Array.from(root.querySelectorAll('.rv'));
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    for (const el of els) {
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight) el.classList.add('in');
      else io.observe(el);
    }
    root.classList.add('io');
    return () => io.disconnect();
  }, []);

  return (
    <div className={site.motion ? 'lla' : 'lla still'}>
      <a className="skip" href="#main">Skip to content</a>
      <Nav />
      <main id="top">
        <span id="main" tabIndex={-1} />
        <Hero />
        <Ticker />
        <About />
        <Tickets />
        <Celebration />
        <Programme />
        <People />
        <Ark />
        <Gala />
        <History />
        <Visit />
        <Register />
      </main>
      <Footer />
      <StickyTickets />
    </div>
  );
}
