import { event } from '../data/anniversary';
import { dateRange, datesConfirmed } from '../lib/event';

/** A slow gold ticker between the hero and the page — decorative (the same facts are in the hero). */
export function Ticker() {
  const items = [
    `Liberland ${event.numeral}`,
    `${dateRange}${datesConfirmed ? '' : ' · provisional'}`,
    `${event.venue.name} · ${event.venue.city} · ${event.venue.country}`,
    'Twelve years of freedom',
    event.motto,
  ];
  const run = (k: string) => (
    <span className="tick-run" key={k}>
      {items.map((t) => <span key={t}>{t}<i>✦</i></span>)}
    </span>
  );
  return (
    <div className="ticker" aria-hidden="true">
      <div className="tick-track">{run('a')}{run('b')}</div>
    </div>
  );
}
