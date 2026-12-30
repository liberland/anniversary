// Tests of the page as it is rendered into HTML: what is shown in which situation.
// Run: npm run test:unit
//
// Only what is in the HTML before any script runs. Clicking, scrolling and motion are tested in a real browser by
// tests/site.test.mjs, and the Luma checkout by tests/tickets.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSite, onSale, comingSoon, text } from './load-site.mjs';

const component = (name, options) => loadSite({ ticketing: comingSoon, ...options }).then(({ render }) => render(`src/components/${name}.tsx`, name));
const wholePage = (options) => loadSite({ ticketing: comingSoon, ...options }).then(({ render }) => render('src/App.tsx', 'App'));
const all = (html, pattern) => [...html.matchAll(pattern)].map((match) => match[1]);

/* ---------- the whole page, in every situation ---------- */

const situations = {
  'before the sale': {},
  'tickets on sale': { ticketing: onSale },
  'sold out': { ticketing: { ...onSale, status: 'soldOut' } },
  'confirmed dates': { data: ({ event }) => { event.dates.status = 'confirmed'; } },
  'no photographs': { data: ({ photos, people }) => [...Object.values(photos), ...people.map((person) => person.portrait)].forEach((photo) => { if (photo) photo.cleared = false; }) },
};
for (const [name, options] of Object.entries(situations)) {
  test(`the page holds together: ${name}`, async () => {
    const html = await wholePage(options);
    const ids = all(html, /\sid="([^"]+)"/g);
    assert.equal(all(html, /<(h1)[ >]/g).length, 1, 'one main heading');
    assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), [], 'no id is used twice');
    for (const target of all(html, /href="#([^"]+)"/g)) assert.ok(ids.includes(target), `#${target} leads somewhere`);
    for (const id of all(html, /aria-(?:labelledby|controls)="([^"]+)"/g)) assert.ok(ids.includes(id), `${id} exists`);
    // A missing value would be printed as one of these words.
    assert.doesNotMatch(text(html), /undefined|null|NaN|\[object/);
  });
}

test('confirming the dates removes every mark of doubt about them', async () => {
  const confirm = ({ event, programme, gala }) => {
    event.dates.status = programme.status = gala.status = 'confirmed';
    programme.days.forEach((day) => day.sessions.forEach((session) => { session.status = 'confirmed'; }));
  };
  // Not the footer, whose general note about provisional information is written by hand.
  const above = async (options) => text((await wholePage(options)).split('<footer')[0]);
  assert.match(await above(), /provisional/i);
  assert.doesNotMatch(await above({ data: confirm }), /provisional/i);
});

test('every link to another site opens safely in a new tab', async () => {
  const links = all(await wholePage({ ticketing: onSale }), /<a ([^>]*target="_blank"[^>]*)>/g);
  assert.ok(links.length > 5);
  for (const link of links) assert.match(link, /rel="noopener"/); // the other site must not control this tab
});

/* ---------- tickets ---------- */

test('before the sale: no price, no checkout, no promise', async () => {
  const html = await wholePage();
  assert.match(text(html), /Tickets on sale soon/);
  assert.doesNotMatch(html, /luma|€|Get tickets/i);
});

test('on sale: types, prices, seller and conditions', async () => {
  const band = await component('Tickets', { ticketing: onSale });
  assert.match(text(band), /Weekend All days · Dinner €100 Select/);
  assert.match(text(band), /Child Free Select/);
  assert.match(text(band), /Sold by Test Seller Ltd\./);
  assert.match(text(band), /Terms .*Refunds .*Privacy/);
  // Each "Select" opens the checkout with its own ticket.
  assert.deepEqual(all(band, /data-luma-ticket-type="([^"]+)"/g), ['ttyp-A', 'ttyp-B']);
});

test('on sale: every checkout button opens the same event', async () => {
  const buttons = all(await wholePage({ ticketing: onSale }), /<a ([^>]*data-luma-action="checkout"[^>]*)>/g);
  assert.ok(buttons.length >= 5);
  for (const button of buttons) {
    assert.match(button, /data-luma-event-id="evt-TEST1"/);
    assert.match(button, /href="https:\/\/luma\.com\/test-event"/); // works even without Luma's script
  }
});

test('on sale on Luma only: plain links, nothing embedded', async () => {
  const html = await wholePage({ ticketing: { ...onSale, checkoutMode: 'external' } });
  assert.doesNotMatch(html, /data-luma-action/);
  assert.match(html, /href="https:\/\/luma\.com\/test-event" target="_blank"/);
});

test('after the sale: what happened, and where to go', async () => {
  const soldOut = text(await component('Tickets', { ticketing: { ...onSale, status: 'soldOut' } }));
  assert.match(soldOut, /Sold out Join the waitlist/);
  const closed = text(await component('Tickets', { ticketing: { ...onSale, status: 'closed' } }));
  assert.match(closed, /Ticket sales have closed Event page/);
});

test('a policy without an address is left out', async () => {
  const legal = (ticketing) => component('Tickets', { ticketing }).then((html) => html.split('band-legal')[1]);
  assert.equal(await legal(comingSoon), undefined); // not even an empty line
  const terms = text('<p ' + await legal({ ...comingSoon, termsUrl: 'https://example.org/t' }));
  assert.match(terms, /Terms/);
  assert.doesNotMatch(terms, /Refunds|Privacy/);
});

test('the bar at the bottom exists only during the sale, hidden at first', async () => {
  assert.equal(await component('StickyTickets'), '');
  assert.match(await component('StickyTickets', { ticketing: onSale }), /^<div class="sticky-tix" aria-hidden="true" inert="">/);
});

/* ---------- programme ---------- */

/** The programme opened on a day with one session, changed as the test needs it. */
const programmeWith = (session, change) => component('Programme', {
  data: (data) => {
    data.people.push({ id: 'yes', name: 'Ann Confirmed', status: 'speaker' }, { id: 'no', name: 'Bob Invited', status: 'pending' });
    data.programme.initialDay = 0;
    data.programme.days[0].sessions = [{ title: 'Talk', start: null, end: null, location: null, speakerIds: [], status: 'proposed', ...session }];
    change?.(data);
  },
}).then(text);

test('the time of a session, as far as it is known', async () => {
  assert.match(await programmeWith({}), /Time TBC Talk Provisional/);
  assert.match(await programmeWith({ start: '14:00' }), /14:00 Talk/);
  assert.match(await programmeWith({ start: '14:00', end: '15:30' }), /14:00–15:30 Talk/);
});

test('a session names the place and only the confirmed speakers', async () => {
  const page = await programmeWith({ location: 'Main hall', speakerIds: ['yes', 'no', 'unknown'], status: 'confirmed' });
  assert.match(page, /Talk Main hall · Ann Confirmed Confirmed/);
  assert.doesNotMatch(page, /Bob/);
});

test('the note says on which side of the anniversary the event is', async () => {
  const around = (start, end) => programmeWith({}, ({ event }) => { event.year = 2027; Object.assign(event.dates, { start, end }); });
  assert.match(await around('2027-04-09', '2027-04-12'), /takes place in the days before it/);
  assert.match(await around('2027-04-14', '2027-04-16'), /takes place in the days after it/);
  // The anniversary on the last or the first day still belongs to the event.
  assert.match(await around('2027-04-10', '2027-04-13'), /takes place around it/);
  assert.match(await around('2027-04-13', '2027-04-16'), /takes place around it/);
});

test('the chosen day is open and the only one reached with Tab', async () => {
  const html = await component('Programme', { data: ({ programme }) => { programme.initialDay = 1; } });
  const tabs = all(html, /<button ([^>]*role="tab"[^>]*)>/g);
  assert.deepEqual(tabs.map((tab) => tab.includes('aria-selected="true"')), tabs.map((_, i) => i === 1));
  assert.deepEqual(tabs.map((tab) => tab.includes('tabindex="0"')), tabs.map((_, i) => i === 1));
});

/* ---------- people ---------- */

const peopleWith = (...statuses) => component('People', {
  data: ({ people }) => {
    const [example] = people;
    people.splice(0, people.length, ...statuses.map((status, i) => ({ ...example, id: `p${i}`, name: `Person ${i}`, status, order: -i })));
  },
});

test('people are sorted by their order, not by their place in the file', async () => {
  assert.match(text(await peopleWith('guest', 'guest')), /Person 1 .*Person 0 /);
});

test('the filter appears only when there is something to choose from', async () => {
  const chips = (html) => all(html, /<button [^>]*class="chip[^>]*>([^<]*)</g);
  assert.deepEqual(chips(await peopleWith('featured', 'featured')), []);
  // Always in the same order, confirmed people first, whoever is first in the file.
  assert.deepEqual(chips(await peopleWith('pending', 'speaker')), ['All', 'Confirmed speaker', 'Participation pending']);
});

test('a person without a portrait gets no empty frame', async () => {
  const html = await component('People', { data: ({ people }) => { people.splice(1); people[0].portrait = null; } });
  assert.match(html, /<article class="person no-ph rv"><h3>/);
});

/* ---------- photographs ---------- */

test('a cleared photograph is offered in all its sizes', async () => {
  const { load } = await loadSite();
  const { resolve } = await load('src/lib/photo.ts');
  const photo = { file: 'lodge', widths: [800, 1400], cleared: true };
  assert.deepEqual(resolve(photo), {
    src: '/images/lodge-1400.webp', // the largest one, for browsers that cannot choose
    srcSet: '/images/lodge-800.webp 800w, /images/lodge-1400.webp 1400w',
    reference: false,
  });
  assert.equal(resolve({ ...photo, cleared: false }), null);
  assert.equal(resolve(null), null);
});

test('a withdrawn photograph disappears together with its caption and credit', async () => {
  // It may have been withdrawn because its author asked for it.
  const mark = (cleared) => ({ photos }) => Object.assign(photos.lodge, { cleared, caption: 'SECRET CAPTION', credit: 'SECRET CREDIT', alt: 'SECRET ALT' });
  assert.equal((await wholePage({ data: mark(true) })).match(/SECRET/g).length, 3);
  assert.doesNotMatch(await wholePage({ data: mark(false) }), /SECRET/);
});

test('the author of several photographs is credited once', async () => {
  const html = await component('Footer', {
    data: ({ photos, people }) => [...Object.values(photos), ...people.map((person) => person.portrait)].forEach((photo, i) => { if (photo) photo.credit = i ? 'Ann' : 'Bob'; }),
  });
  assert.match(html, /Photographs: Bob · Ann\./);
});

/* ---------- small things ---------- */

test('the length of the event counts the first and the last day', async () => {
  const about = text(await component('About', { data: ({ event }) => Object.assign(event.dates, { start: '2027-04-09', end: '2027-04-12' }) }));
  assert.match(about, /4 days at/);
});

test('an e-mail address in a text becomes a link, and the rest stays', async () => {
  const { render } = await loadSite();
  const linkify = (value) => render('src/components/Tag.tsx', 'Linkify', { text: value });
  assert.equal(await linkify('Write to a@example.org for help.'), 'Write to <a href="mailto:a@example.org">a@example.org</a> for help.');
  assert.equal(await linkify('No address here.'), 'No address here.');
});

test('the note about Serbia is on the page', async () => {
  // Visitors must not think that they are travelling to Liberland itself.
  assert.match(text(await component('Visit')), /The venue is in Serbia/);
});
