// Tests of src/lib/head.ts: what search engines and link previews are told.
// Run: npm run test:unit
//
// Nobody sees these tags on the page, so a mistake in them can stay there for months.
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { loadSite, onSale, comingSoon } from './load-site.mjs';

async function headTags(options) {
  const { load } = await loadSite({ ticketing: comingSoon, ...options });
  return (await load('src/lib/head.ts')).headTags();
}
/** The structured data (schema.org) as objects. */
const structuredData = (head) => [...head.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map((match) => JSON.parse(match[1]));
const eventIn = (head) => structuredData(head).find((data) => data['@type'] === 'Event');
const confirmed = ({ event }) => { event.dates.status = 'confirmed'; };

delete process.env.SITE_URL; // a value left over in the terminal must not decide the result
afterEach(() => { delete process.env.SITE_URL; });

/* ---------- title, search engines, previews ---------- */

test('special characters in the texts cannot break the tags', async () => {
  const head = await headTags({ data: ({ site }) => { site.title = 'A "B" <C> & D'; } });
  assert.ok(head.includes('<title>A &quot;B&quot; &lt;C&gt; &amp; D</title>'));
  assert.ok(head.includes('<meta property="og:title" content="A &quot;B&quot; &lt;C&gt; &amp; D">'));
});

test('text in the structured data cannot end the script early', async () => {
  const head = await headTags({ data: ({ site, event }) => { site.description = '</script><b>'; event.dates.status = 'provisional'; } });
  assert.equal(structuredData(head)[0].description, '</script><b>'); // still the same text when read
  assert.equal(head.match(/<\/script>/g).length, 1); // and only the real end of the element
});

test('search engines are let in only when the site says so', async () => {
  const robots = async (indexable) => (await headTags({ data: ({ site }) => { site.indexable = indexable; } })).match(/name="robots" content="([^"]*)"/)[1];
  assert.equal(await robots(false), 'noindex, nofollow');
  assert.equal(await robots(true), 'index, follow');
});

test('a preview deployment uses its own address everywhere', async () => {
  process.env.SITE_URL = 'https://preview.example.org/xii/';
  const head = await headTags();
  assert.ok(head.includes('<link rel="canonical" href="https://preview.example.org/xii/">'));
  assert.match(head, /property="og:image" content="https:\/\/preview\.example\.org\/xii\/[^/"]+"/);
  assert.equal(structuredData(head)[0].url, 'https://preview.example.org/xii/');
});

/* ---------- the event ---------- */

test('provisional dates are not published as an event', async () => {
  // Search engines would show them as fact, and people would book flights.
  const head = await headTags({ data: ({ event }) => { event.dates.status = 'provisional'; } });
  assert.deepEqual(structuredData(head).map((data) => data['@type']), ['WebPage']);
});

test('confirmed dates are published, with the venue in Serbia', async () => {
  const event = eventIn(await headTags({
    data: (data) => { confirmed(data); Object.assign(data.event.dates, { start: '2027-04-09', end: '2027-04-12' }); },
  }));
  assert.equal(event.startDate, '2027-04-09');
  assert.equal(event.endDate, '2027-04-12');
  assert.equal(event.location.address.addressCountry, 'RS'); // Liberland is not a country code search engines know
});

test('only confirmed speakers are published as performers', async () => {
  const none = eventIn(await headTags({ data: (data) => { confirmed(data); data.people.forEach((person) => { person.status = 'featured'; }); } }));
  assert.equal('performer' in none, false);

  const one = eventIn(await headTags({
    data: (data) => { confirmed(data); data.people.forEach((person, i) => { person.status = i ? 'guest' : 'speaker'; person.name = `Person ${i}`; }); },
  }));
  assert.deepEqual(one.performer, [{ '@type': 'Person', name: 'Person 0' }]);
});

test('tickets are published only while they are on sale', async () => {
  assert.equal('offers' in eventIn(await headTags({ data: confirmed })), false);

  // The free ticket has no price, so it is not an offer.
  const listed = eventIn(await headTags({ data: confirmed, ticketing: onSale }));
  assert.deepEqual(listed.offers, [{ '@type': 'Offer', name: 'Weekend', url: onSale.eventUrl, price: 100, priceCurrency: 'EUR' }]);

  // Without a list of types there is still the link, but no invented price.
  const unlisted = eventIn(await headTags({ data: confirmed, ticketing: { ...onSale, ticketTypes: [] } }));
  assert.deepEqual(unlisted.offers, { '@type': 'Offer', url: onSale.eventUrl });
});
