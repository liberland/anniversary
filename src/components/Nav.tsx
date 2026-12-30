import { useEffect, useRef, useState } from 'react';
import shield from '../assets/shield-64.webp';
import { event } from '../data/anniversary';
import { ticketLabel, ticketsLive } from '../config/ticketing';
import { dateRangeShort, galaWeekday } from '../lib/event';
import { TicketButton } from './TicketButton';

/** The row of links on wide screens. */
const LINKS = [
  ['#experience', 'Celebration'],
  ['#programme', 'Programme'],
  ['#faces', 'People'],
  ['#ark', 'Ark Village'],
  ['#gala', 'Gala'],
  ['#visit', 'Visit'],
] as const;

/** The menu on phones and tablets: more links, each with a short note at the end of the line. */
const MOBILE_LINKS: [href: string, label: string, note: string][] = [
  ['#about', 'Twelve years', '2015'],
  ['#experience', 'The celebration', ''],
  ['#programme', 'Programme', dateRangeShort.replace(/ \d{4}$/, '')], // 9–12 Apr, without the year
  ['#faces', 'The people', ''],
  ['#ark', 'Ark Village', event.venue.city],
  ['#gala', 'The gala', galaWeekday],
  ['#story', 'History', `2015–${event.year}`],
  ['#visit', 'Practical information', ''],
  ['#tickets', 'Tickets', ticketsLive ? 'On sale' : 'Soon'],
];

/** The bar at the top of the page. The menu opens below 1101px, the breakpoint used in anniversary.css. */
export function Nav() {
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    // Escape closes the menu and returns the focus to where it came from.
    const onKey = (keyEvent: KeyboardEvent) => {
      if (keyEvent.key === 'Escape') { setOpen(false); menuButton.current?.focus(); }
    };
    // Close if the layout grows past the tablet breakpoint while open.
    const wideScreen = window.matchMedia('(min-width: 1101px)');
    const onWidthChange = () => wideScreen.matches && setOpen(false);
    document.addEventListener('keydown', onKey);
    wideScreen.addEventListener('change', onWidthChange);
    return () => { document.removeEventListener('keydown', onKey); wideScreen.removeEventListener('change', onWidthChange); };
  }, [open]);

  return (
    <header className="nav">
      <div className="wrap nav-in">
        <a className="brand" href="#top" aria-label={`${event.name}, back to top`}>
          <img src={shield} width="26" height="36" alt="" />
          <span className="brand-t">Liberland</span>
          <span className="brand-xii" aria-hidden="true">{event.numeral}</span>
        </a>
        <nav className="nav-links" aria-label="Sections">
          {LINKS.map(([href, label]) => <a key={href} href={href}>{label}</a>)}
        </nav>
        {/* One for each layout; anniversary.css shows the right one. */}
        <TicketButton className="btn btn-gold nav-tix">{ticketLabel}</TicketButton>
        <TicketButton className="btn btn-gold nav-tix-m">{ticketLabel}</TicketButton>
        <button
          ref={menuButton}
          className="menu-btn"
          type="button"
          aria-expanded={open}
          aria-controls="mnav"
          onClick={() => setOpen(!open)}
        >
          {open ? 'Close' : 'Menu'}
        </button>
      </div>
      <nav id="mnav" className={open ? 'mnav open' : 'mnav'} aria-label="Sections, mobile">
        {MOBILE_LINKS.map(([href, label, note]) => (
          <a key={href} href={href} onClick={() => setOpen(false)}>
            {label} {note && <span>{note}</span>}
          </a>
        ))}
      </nav>
    </header>
  );
}
