import { formatPrice, ticketing, ticketsEnded, ticketsLive, type TicketType } from '../config/ticketing';
import { event } from '../data/anniversary';
import { dateRange, datesConfirmed, mailto } from '../lib/event';
import { useLumaCheckout } from '../lib/luma';
import { Arrow, NewTab, Pill } from './Tag';
import { TicketButton } from './TicketButton';

/** One ticket type: name, what it includes, price and its own button. */
function TicketRow({ type }: { type: TicketType }) {
  const details = [...type.includes, type.conditions, type.availability].filter(Boolean);
  return (
    <li className="tix-row">
      <div>
        <h3 className="tix-name">{type.name}</h3>
        {details.length > 0 && <p className="tix-inc">{details.join(' · ')}</p>}
      </div>
      <p className="tix-price">{formatPrice(type.price)}</p>
      <TicketButton className="btn btn-line btn-sm" ticketTypeId={type.id} label={`Select ${type.name}`}>Select</TicketButton>
    </li>
  );
}

/** Tickets are on sale: the types (if listed), the button, and who sells them. */
function OnSale() {
  const checkout = useLumaCheckout(ticketing.checkoutMode === 'embedded');
  return (
    <>
      {ticketing.ticketTypes.length > 0 && (
        <ul className="tix" aria-label="Ticket types">
          {ticketing.ticketTypes.map((type) => <TicketRow key={type.id} type={type} />)}
        </ul>
      )}
      <div className="band-cta">
        <TicketButton className="btn btn-gold">Get tickets <Arrow /></TicketButton>
        {/* Apple Pay does not work inside the embedded checkout, only on Luma's own page. */}
        <a className="tlink" href={ticketing.eventUrl!} target="_blank" rel="noopener">Open on Luma (Apple Pay) <Arrow c="↗" /><NewTab /></a>
      </div>
      {checkout === 'failed' && <p className="band-note" role="status">The embedded checkout could not load here, so the buttons open the event on Luma.</p>}
      <p className="band-note">
        Sold by {ticketing.sellerLegalName}. Payment is handled securely by Luma and Stripe; this website never sees your card
        details.
      </p>
    </>
  );
}

/** Sold out or closed: what happened, and a link to the event page. */
function SalesEnded() {
  const soldOut = ticketing.status === 'soldOut';
  return (
    <>
      <p className="band-state">{soldOut ? 'Sold out' : 'Ticket sales have closed'}</p>
      <div className="band-cta">
        <a className="btn btn-line" href={ticketing.eventUrl!} target="_blank" rel="noopener">{soldOut ? 'Join the waitlist' : 'Event page'} <Arrow c="↗" /><NewTab /></a>
      </div>
    </>
  );
}

/** Not on sale yet. No prices and no date, because none is confirmed. */
function OnSaleSoon() {
  return (
    <>
      <p className="band-state">{ticketing.soon.title}</p>
      <p className="band-text">{ticketing.soon.text}</p>
      <div className="band-cta">
        <a className="btn btn-line" href={mailto(`${event.name} ${event.year} — tickets`)}>Ask the organisers</a>
      </div>
    </>
  );
}

/** Links to the seller's conditions. Those without an address are left out. */
function PolicyLinks() {
  const policies = [
    { label: 'Terms', href: ticketing.termsUrl },
    { label: 'Refunds', href: ticketing.refundPolicyUrl },
    { label: 'Privacy', href: ticketing.privacyPolicyUrl },
  ].filter((policy) => policy.href);
  if (!policies.length) return null;
  return (
    <p className="band-legal">
      {policies.map(({ label, href }) => <a key={href} href={href!} target="_blank" rel="noopener">{label}<NewTab /></a>)}
    </p>
  );
}

/** 3 · Join the Celebration — a compact ticket band. Prices and ticket types come only from src/config/ticketing.ts. */
export function Tickets() {
  return (
    <section id="tickets" className="tix-sec" aria-labelledby="tix-title">
      <div className="wrap">
        <div className="band rv">
          <div className="band-l">
            <p className="eyebrow">Twelve years · {event.venue.name}</p>
            <h2 id="tix-title" className="h2">Join the Celebration</h2>
            <p className="band-sub">Celebrate twelve years of Liberland at {event.venue.name} on the Danube.</p>
            <p className="band-when">
              {dateRange} · {event.venue.city}, {event.venue.country}
              {!datesConfirmed && <Pill prov>Provisional dates</Pill>}
            </p>
          </div>

          <div className="band-r">
            {ticketsLive ? <OnSale /> : ticketsEnded ? <SalesEnded /> : <OnSaleSoon />}
            <PolicyLinks />
          </div>
        </div>
      </div>
    </section>
  );
}
