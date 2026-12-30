// Tests of src/lib/dates.ts and src/lib/event.ts: dates as text, and the wording worked out from the data.
// Run: npm run test:unit
//
// The dates of the event are set here, not taken from the data file, so that moving the real event breaks nothing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSite } from './load-site.mjs';

const { load } = await loadSite();
const dates = await load('src/lib/dates.ts');

/* ---------- one date ---------- */

test('a date is taken apart, with the right weekday', () => {
  assert.deepEqual(dates.parts('2027-04-09'), { year: 2027, monthNumber: 4, month: 'April', day: 9, weekday: 'Friday' });
  // The first and the last month: a list that starts at zero is easy to miss by one.
  assert.equal(dates.parts('2027-01-01').month, 'January');
  assert.equal(dates.parts('2027-12-31').month, 'December');
});

test('the same date in the four forms the page uses', () => {
  assert.equal(dates.long('2015-04-13'), '13 April 2015');
  assert.equal(dates.withWeekday('2027-04-10'), 'Saturday 10 April 2027');
  assert.equal(dates.short('2027-04-10'), 'Sat 10 Apr 2027');
  assert.equal(dates.shortNoDay('2015-04-13'), '13 Apr 2015');
});

/* ---------- a range of dates ---------- */

test('a range says the month and the year only once when it can', () => {
  assert.equal(dates.range('2027-04-09', '2027-04-12'), '9–12 April 2027');
  assert.equal(dates.range('2027-04-29', '2027-05-02'), '29 April – 2 May 2027');
  assert.equal(dates.range('2026-12-30', '2027-01-02'), '30 December 2026 – 2 January 2027');
});

test('a range of a single day is just that day', () => {
  assert.equal(dates.range('2027-04-09', '2027-04-09'), '9 April 2027');
});

test('the same month in two different years is not one month', () => {
  assert.equal(dates.range('2026-04-09', '2027-04-12'), '9 April 2026 – 12 April 2027');
});

test('a short range shortens both months', () => {
  assert.equal(dates.range('2027-04-09', '2027-04-12', 'short'), '9–12 Apr 2027');
  assert.equal(dates.range('2027-04-29', '2027-05-02', 'short'), '29 Apr – 2 May 2027');
  assert.equal(dates.range('2026-12-30', '2027-01-02', 'short'), '30 Dec 2026 – 2 Jan 2027');
});

/* ---------- the anniversary ---------- */

test('the anniversary is the founding day in another year', () => {
  assert.equal(dates.anniversaryIn(2027, '2015-04-13'), '2027-04-13');
});

test('years in Roman numerals', () => {
  assert.equal(dates.toRoman(2015), 'MMXV');
  assert.equal(dates.toRoman(2027), 'MMXXVII');
  // Pairs written by subtraction, all of them at once.
  assert.equal(dates.toRoman(1994), 'MCMXCIV');
  assert.equal(dates.toRoman(2449), 'MMCDXLIX');
});

/* ---------- wording worked out from the data ---------- */

/** src/lib/event.ts with the event on 9–12 April 2027 and the gala on the 10th. */
async function eventWith(change) {
  const site = await loadSite({
    data: (data) => {
      Object.assign(data.event, { year: 2027 });
      Object.assign(data.event.dates, { start: '2027-04-09', end: '2027-04-12', status: 'provisional' });
      data.gala.date = '2027-04-10';
      change?.(data);
    },
  });
  return site.load('src/lib/event.ts');
}

test('all dates on the page follow from the data', async () => {
  const event = await eventWith();
  assert.equal(event.dateRange, '9–12 April 2027');
  assert.equal(event.dateRangeShort, '9–12 Apr 2027');
  assert.equal(event.foundingLong, '13 April 2015');
  assert.equal(event.foundingShort, '13 Apr 2015');
  assert.equal(event.foundingYear, 2015);
  assert.equal(event.anniversaryDayLong, 'Tuesday 13 April 2027');
  assert.equal(event.galaDay, 'Saturday 10 April 2027');
  assert.equal(event.galaWeekday, 'Saturday');
});

test('dates are called provisional until they are confirmed', async () => {
  assert.equal((await eventWith()).provisionalSuffix, ' · provisional');
  const confirmed = await eventWith(({ event }) => { event.dates.status = 'confirmed'; });
  assert.equal(confirmed.provisionalSuffix, '');
  assert.equal(confirmed.datesConfirmed, true);
});

test('a cancelled session disappears and the others stay', async () => {
  let before;
  const { visibleDays } = await eventWith(({ programme }) => {
    before = programme.days[0].sessions.map((session) => session.title);
    programme.days[0].sessions[0].status = 'cancelled';
  });
  assert.deepEqual(visibleDays[0].sessions.map((session) => session.title), before.slice(1));
});

test('the address of the venue website is shortened for reading', async () => {
  const { venueHost } = await eventWith(({ event }) => { event.venue.url = 'https://ark.example.org/'; });
  assert.equal(venueHost, 'ark.example.org');
});

test('an e-mail link can carry a subject', async () => {
  const { mailto } = await eventWith(({ event }) => { event.contact.email = 'a@example.org'; });
  assert.equal(mailto(), 'mailto:a@example.org');
  // An unescaped "&" would end the subject and start another field of the e-mail.
  assert.equal(mailto('Food & tickets'), 'mailto:a@example.org?subject=Food%20%26%20tickets');
});
