import { site } from './data/anniversary';
import { useScrollReveal } from './lib/reveal';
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

/** The whole page: the sections in the order the visitor reads them (the same as in README.md). */
export function App() {
  useScrollReveal();

  return (
    <div className={site.motion ? 'lla' : 'lla still'}>
      <a className="skip" href="#main">Skip to content</a>
      <Nav />
      <main id="top">
        {/* Where "Skip to content" leads. tabIndex lets it take the keyboard focus. */}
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
