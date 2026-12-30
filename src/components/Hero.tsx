import shield from '../assets/shield-160.webp';
import { event, photos, site } from '../data/anniversary';
import { dateRange, datesConfirmed, foundingLong } from '../lib/event';
import { Confetti } from './Confetti';
import { Img } from './Photo';
import { Seal } from './Seal';
import { Arrow } from './Tag';
import { TicketButton } from './TicketButton';
import { ticketing, ticketsLive } from '../config/ticketing';

/**
 * 1 · The hero — black and flag-gold, the Ark Village lodge in a gilded arch with the XII seal and a burst of confetti.
 * The classes a1–a6 set the order in which the lines of text appear.
 */
export function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-glow" aria-hidden="true" />
      <Confetti />
      <div className="wrap hero-grid">
        <div className="hero-text">
          <div className="hero-mark a1">
            <img src={shield} width="38" height="53" alt="" />
            <span>{site.organiser.name} · since {foundingLong}</span>
          </div>
          <h1 id="hero-title">
            <span className="h1-a a2">Liberland</span>
            <span className="h1-b a3">{event.number}th Anniversary</span>
          </h1>
          <p className="hero-tag a4">Twelve Years of Freedom, Community &amp; the Future</p>
          <dl className="hero-facts a5">
            <div><dt>Dates</dt><dd>{dateRange}</dd></div>
            <div><dt>Venue</dt><dd>{event.venue.name} · {event.venue.city}, {event.venue.country}</dd></div>
          </dl>
          {!datesConfirmed && <p className="hero-note a5">Provisional dates — subject to confirmation</p>}
          <div className="hero-cta a6">
            {/* The gold button is always something the visitor can do now: buy, or read on while there is nothing to buy. */}
            {ticketsLive ? (
              <>
                <TicketButton className="btn btn-gold btn-lg">Get tickets <Arrow /></TicketButton>
                <a className="tlink" href="#experience">Explore the celebration</a>
              </>
            ) : (
              <>
                <a className="btn btn-gold btn-lg" href="#experience">Explore the celebration <Arrow /></a>
                <a className="tlink" href="#tickets">Tickets · {ticketing.soon.title.replace(/^Tickets /, '')}</a>
              </>
            )}
          </div>
        </div>
        <div className="hero-art">
          <figure className="hero-arch">
            <div className="arch-in">
              <Img photo={photos.lodgeDay} className="hero-photo" sizes="(max-width: 1100px) 90vw, 460px" eager />
            </div>
            {photos.lodgeDay.caption && <figcaption>{photos.lodgeDay.caption}</figcaption>}
          </figure>
          <Seal className="seal seal-hero" />
          <span className="glint g1" aria-hidden="true" /><span className="glint g2" aria-hidden="true" />
          <span className="glint g3" aria-hidden="true" /><span className="glint g4" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
