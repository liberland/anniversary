/* Values worked out from src/data/anniversary.ts and used in several sections, computed once. The data file holds
   each fact in one form; the other forms a sentence needs are made here. */
import { event, programme, gala } from '../data/anniversary';
import { anniversaryIn, long, parts, range, shortNoDay, withWeekday } from './dates';

/* ---------- when ---------- */

export const datesConfirmed = event.dates.status === 'confirmed';
/** Added after a date until the organisers confirm it. Empty afterwards. */
export const provisionalSuffix = datesConfirmed ? '' : ' · provisional';
export const dateRange = range(event.dates.start, event.dates.end); // 9–12 April 2027
export const dateRangeShort = range(event.dates.start, event.dates.end, 'short'); // 9–12 Apr 2027

/** The day of the proclamation, 13 April 2015. Not one of the event dates. */
export const foundingLong = long(event.founding.date);
export const foundingShort = shortNoDay(event.founding.date);
export const foundingYear = parts(event.founding.date).year;
/** The same day in the event year (13 April 2027). It may fall outside the event. */
export const anniversaryDay = anniversaryIn(event.year, event.founding.date);
export const anniversaryDayLong = withWeekday(anniversaryDay);

export const galaDay = withWeekday(gala.date);
export const galaWeekday = parts(gala.date).weekday;

/* ---------- what and where ---------- */

/** The programme without cancelled sessions. */
export const visibleDays = programme.days.map((day) => ({
  ...day,
  sessions: day.sessions.filter((session) => session.status !== 'cancelled'),
}));

/** The venue's website as people read it: "ark.ll.land". */
export const venueHost = event.venue.url.replace(/^https?:\/\//, '').replace(/\/$/, '');

/** A link that opens an e-mail to the organisers, with the subject filled in if one is given. */
export const mailto = (subject?: string) =>
  `mailto:${event.contact.email}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`;
