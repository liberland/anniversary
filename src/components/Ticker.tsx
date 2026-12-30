import { event } from '../data/anniversary';
import { dateRange, provisionalSuffix } from '../lib/event';

/** A slow gold ticker between the hero and the page — decorative (the same facts are in the hero). */
export function Ticker() {
  const items = [
    `Liberland ${event.numeral}`,
    `${dateRange}${provisionalSuffix}`,
    `${event.venue.name} · ${event.venue.city} · ${event.venue.country}`,
    'Twelve years of freedom',
    event.motto,
  ];
  const run = (key: string) => (
    <span className="tick-run" key={key}>
      {items.map((item) => <span key={item}>{item}<i>✦</i></span>)}
    </span>
  );
  return (
    <div className="ticker" aria-hidden="true">
      {/* Twice: the animation moves the track by half its width, so the second run ends up exactly where the first
          one started and the loop has no visible seam. */}
      <div className="tick-track">{run('a')}{run('b')}</div>
    </div>
  );
}
