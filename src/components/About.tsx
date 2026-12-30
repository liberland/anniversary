import flag from '../assets/flag-120.webp';
import { event, photos } from '../data/anniversary';
import { foundingLong, foundingYear } from '../lib/event';
import { Figure } from './Photo';
import { CountUp } from './CountUp';

const MS_PER_DAY = 24 * 60 * 60 * 1000;
/** Length of the event. Plus one, because the first and the last day both count. */
const days = Math.round((Date.parse(event.dates.end) - Date.parse(event.dates.start)) / MS_PER_DAY) + 1;

/** 2 · Twelve years of Liberland — three numbers that count up, then the founding. */
export function About() {
  return (
    <section id="about" className="sec" aria-labelledby="about-title">
      <div className="wrap">
        <ul className="stats rv" aria-label="The anniversary in numbers">
          <li><span className="stat-n"><CountUp to={event.number} /></span><span className="stat-l">years of Liberland</span></li>
          <li><span className="stat-n"><CountUp to={days} /></span><span className="stat-l">days at {event.venue.name}</span></li>
          {/* A year counted from zero would only flicker, so it starts 40 years earlier. */}
          <li><span className="stat-n"><CountUp to={foundingYear} from={foundingYear - 40} /></span><span className="stat-l">proclaimed on the Danube</span></li>
        </ul>
      </div>
      <div className="wrap about-grid">
        <Figure photo={photos.presidentGuests} className="rv" sizes="(max-width: 1100px) 100vw, 640px" />
        <div className="about-txt rv">
          <h2 id="about-title" className="h2">Twelve years of Liberland</h2>
          <p className="about-date">Proclaimed {foundingLong}, on the banks of the Danube</p>
          <p className="lead">
            On {foundingLong}, Liberland was proclaimed on the banks of the Danube. Twelve years later, its community
            continues to bring together people interested in individual liberty, innovation, voluntary cooperation and new
            approaches to governance.
          </p>
          <p className="body">
            For the annual anniversary celebration, Liberlanders and friends gather at {event.venue.name} to commemorate the
            project’s founding, reconnect, exchange ideas and celebrate together.
          </p>
          <dl className="facts">
            <div><dt>Proclaimed</dt><dd>{foundingLong}</dd></div>
            <div><dt>Place</dt><dd>{event.founding.place}</dd></div>
            <div><dt>Motto</dt><dd><img src={flag} width="30" height="20" alt="Flag of Liberland" loading="lazy" />{event.motto}</dd></div>
          </dl>
        </div>
      </div>
    </section>
  );
}
