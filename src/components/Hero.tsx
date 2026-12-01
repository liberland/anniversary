import shield from '../assets/shield-160.webp';
import { photos, site } from '../data/anniversary';
import { dateRange, datesConfirmed, foundingLong } from '../lib/event';
import { event } from '../data/anniversary';
import { Img } from './Photo';
import { Seal } from './Seal';
import { Arrow } from './Tag';
import { TicketButton } from './TicketButton';
import { ticketing, ticketsLive } from '../config/ticketing';

/** A · Full-bleed hero over Ark Village, framed like an invitation, with the gold XII seal. */
export function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <figure className="hero-bg">
        <Img photo={photos.aerial} className="hero-photo" sizes="100vw" eager />
        {photos.aerial.caption && <figcaption>{photos.aerial.caption}</figcaption>}
      </figure>
      <div className="hero-veil" aria-hidden="true" />
      <div className="wrap hero-in">
        <div className="hero-text">
          <div className="hero-mark">
            <img src={shield} width="38" height="53" alt="" />
            <span>{site.organiser.name} · since {foundingLong}</span>
          </div>
          <h1 id="hero-title">
            <span className="h1-a">Liberland</span>
            <span className="h1-b">{event.number}th Anniversary</span>
          </h1>
          <p className="hero-tag">Twelve Years of Freedom, Community &amp; the Future</p>
          <dl className="hero-facts">
            <div><dt>Dates</dt><dd>{dateRange}</dd></div>
            <div><dt>Venue</dt><dd>{event.venue.name} · {event.venue.city}, {event.venue.country}</dd></div>
          </dl>
          {!datesConfirmed && <p className="hero-note">Provisional dates — subject to confirmation</p>}
          <div className="hero-cta">
            {ticketsLive ? (
              <>
                <TicketButton className="btn btn-gold btn-lg">Get tickets <Arrow /></TicketButton>
                <a className="tlink" href="#experience">Explore the celebration</a>
              </>
            ) : (
              <>
                <a className="btn btn-gold" href="#experience">Explore the celebration <Arrow /></a>
                <a className="tlink" href="#tickets">Tickets · {ticketing.soon.title.replace(/^Tickets /, '')}</a>
              </>
            )}
          </div>
        </div>
        <Seal className="seal seal-hero" />
      </div>
    </section>
  );
}
