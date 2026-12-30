/* Dates as text. Every function takes an ISO date ("2027-04-09"). Uses UTC throughout, so the weekday never
   depends on the visitor's time zone. */
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** Takes a date apart: { year: 2027, monthNumber: 4, month: "April", day: 9, weekday: "Friday" }. */
export function parts(iso: string) {
  const [year, monthNumber, day] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(year, monthNumber - 1, day));
  return { year, monthNumber, month: MONTHS[monthNumber - 1], day, weekday: DAYS[date.getUTCDay()] };
}

/** "April" → "Apr", "Saturday" → "Sat". */
const abbreviate = (name: string) => name.slice(0, 3);

/** "13 April 2015" */
export const long = (iso: string) => { const p = parts(iso); return `${p.day} ${p.month} ${p.year}`; };
/** "Saturday 10 April 2027" */
export const withWeekday = (iso: string) => `${parts(iso).weekday} ${long(iso)}`;
/** "13 Apr 2015" */
export const shortNoDay = (iso: string) => { const p = parts(iso); return `${p.day} ${abbreviate(p.month)} ${p.year}`; };
/** "Sat 10 Apr 2027" */
export const short = (iso: string) => `${abbreviate(parts(iso).weekday)} ${shortNoDay(iso)}`;

/** "9–12 April 2027". Says the month and the year only once when both ends share them. */
export function range(start: string, end: string, monthStyle: 'long' | 'short' = 'long') {
  const from = parts(start);
  const to = parts(end);
  const fromMonth = monthStyle === 'long' ? from.month : abbreviate(from.month);
  const toMonth = monthStyle === 'long' ? to.month : abbreviate(to.month);
  const sameYear = from.year === to.year;
  const sameMonth = sameYear && from.monthNumber === to.monthNumber;

  if (sameMonth && from.day === to.day) return `${from.day} ${fromMonth} ${from.year}`;
  if (sameMonth) return `${from.day}–${to.day} ${fromMonth} ${from.year}`;
  if (sameYear) return `${from.day} ${fromMonth} – ${to.day} ${toMonth} ${from.year}`;
  return `${from.day} ${fromMonth} ${from.year} – ${to.day} ${toMonth} ${to.year}`;
}

/** The founding day in another year: (2027, "2015-04-13") → "2027-04-13". */
export function anniversaryIn(year: number, foundingIso: string) {
  return `${year}${foundingIso.slice(4)}`;
}

/** Roman numerals for years: 2015 → "MMXV". */
export function toRoman(year: number) {
  // Includes the subtractive pairs (CM, IV, …), so taking the largest that still fits is always right.
  const numerals: [number, string][] = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let rest = year;
  let roman = '';
  for (const [value, letters] of numerals) {
    while (rest >= value) { roman += letters; rest -= value; }
  }
  return roman;
}
