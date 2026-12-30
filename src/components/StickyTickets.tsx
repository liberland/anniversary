import { useEffect, useState } from 'react';
import { ticketsLive } from '../config/ticketing';
import { dateRangeShort, provisionalSuffix } from '../lib/event';
import { TicketButton } from './TicketButton';

/**
 * Compact bottom bar on phones and tablets — only while tickets are actually on sale. It appears after the hero
 * and hides whenever the ticket section, the final invitation or the footer is on screen, so it never covers them.
 */
export function StickyTickets() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!ticketsLive) return;
    const watched = document.querySelectorAll('.hero, #tickets, #register, .foot');
    // The observer reports only what has changed, so remember which of them are on the screen.
    const visible = new Set<Element>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      setShow(visible.size === 0);
    });
    watched.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);
  // Makes room under the page, so that the bar does not cover its last lines.
  useEffect(() => {
    document.documentElement.classList.toggle('has-sticky', show);
  }, [show]);
  if (!ticketsLive) return null;
  // inert takes a hidden bar out of the keyboard order. It is passed as an attribute because React 18 does not know it.
  return (
    <div className={show ? 'sticky-tix on' : 'sticky-tix'} aria-hidden={!show} {...(!show ? { inert: '' } : {})}>
      <p><strong>Liberland XII</strong><span>{dateRangeShort}{provisionalSuffix}</span></p>
      <TicketButton className="btn btn-gold">Get tickets</TicketButton>
    </div>
  );
}
