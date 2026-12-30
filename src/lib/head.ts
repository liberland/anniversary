/* <head> tags generated at build time from src/data/anniversary.ts: title, search engines, link previews and
   structured data (schema.org). Put into index.html by vite.config.ts. */
import { event, people, site } from '../data/anniversary';
import { ticketing, ticketsLive } from '../config/ticketing';

/** Text that is safe inside HTML and inside an attribute. */
const esc = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const organiser = { '@type': 'Organization', name: site.organiser.name, url: site.organiser.url };

export function headTags() {
  // SITE_URL overrides the canonical address for a preview deployment (e.g. https://liberlandlimited.com/anniversary/).
  const url = process.env.SITE_URL ?? site.url;
  const image = new URL(site.socialImage, url).href;

  const structuredData: object[] = [webPage(url)];
  // schema.org/Event only once the organisers confirm the dates. Provisional dates are never published as fact.
  if (event.dates.status === 'confirmed') structuredData.push(anniversaryEvent(url, image));

  return [
    ...metaTags(url, image),
    // "<" is written as \u003c so that no text can end the script element early.
    ...structuredData.map((data) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`),
  ].join('\n    ');
}

function metaTags(url: string, image: string) {
  return [
    `<title>${esc(site.title)}</title>`,
    `<meta name="description" content="${esc(site.description)}">`,
    `<meta name="robots" content="${site.indexable ? 'index, follow' : 'noindex, nofollow'}">`,
    `<link rel="canonical" href="${esc(url)}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${esc(site.organiser.name)}">`,
    `<meta property="og:locale" content="${esc(site.locale)}">`,
    `<meta property="og:title" content="${esc(site.title)}">`,
    `<meta property="og:description" content="${esc(site.description)}">`,
    `<meta property="og:url" content="${esc(url)}">`,
    `<meta property="og:image" content="${esc(image)}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="${esc(site.socialImageAlt)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${esc(site.title)}">`,
    `<meta name="twitter:description" content="${esc(site.description)}">`,
    `<meta name="twitter:image" content="${esc(image)}">`,
    `<meta name="twitter:image:alt" content="${esc(site.socialImageAlt)}">`,
  ];
}

/** The venue, correctly in Serbia. */
function venuePlace() {
  const { name, url, street, postcode, city, countryCode } = event.venue;
  return {
    '@type': 'Place',
    name,
    url,
    address: { '@type': 'PostalAddress', streetAddress: street, postalCode: postcode, addressLocality: city, addressCountry: countryCode },
  };
}

/** Always published: the page and the venue. No dates, prices or performers. */
function webPage(url: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: site.title,
    description: site.description,
    url,
    inLanguage: 'en',
    publisher: organiser,
    about: venuePlace(),
  };
}

/** Published only with confirmed dates. Performers and offers are left out until there are any. */
function anniversaryEvent(url: string, image: string) {
  const performers = people
    .filter((person) => person.status === 'speaker')
    .map((person) => ({ '@type': 'Person', name: person.name }));
  return {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: `${event.name} ${event.year}`,
    description: site.description,
    startDate: event.dates.start,
    endDate: event.dates.end,
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    image: [image],
    url,
    location: venuePlace(),
    organizer: organiser,
    ...(performers.length ? { performer: performers } : {}),
    ...(ticketsLive ? { offers: ticketOffers() } : {}),
  };
}

/** Only links to the authorised booking page; prices appear only as configured from the Luma event. */
function ticketOffers() {
  if (!ticketing.ticketTypes.length) return { '@type': 'Offer', url: ticketing.eventUrl };
  return ticketing.ticketTypes
    .filter((type) => type.price)
    .map((type) => ({ '@type': 'Offer', name: type.name, url: ticketing.eventUrl, price: type.price!.amount, priceCurrency: type.price!.currency }));
}
