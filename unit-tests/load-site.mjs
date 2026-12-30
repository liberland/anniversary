// Loads the site's own modules in Node, with the data changed as a test needs it.
//
//   const { load, render } = await loadSite({
//     data: ({ event }) => { event.dates.status = 'confirmed'; },   // changes src/data/anniversary.ts
//     ticketing: onSale,                                            // replaces src/config/ticketing.ts
//   });
//   const { headTags } = await load('src/lib/head.ts');             // any module of the site
//   const html = await render('src/components/Gala.tsx', 'Gala');   // a component as HTML
//
// Why the change comes first: most of the wording ("9–12 April 2027", "· provisional") is worked out once, when a
// module is loaded. Every call of loadSite() therefore starts again with fresh modules and unchanged data.
//
// The TypeScript is translated by Vite, the same tool that builds the site. Nothing is written to disk and no port is
// opened.
import { after } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));

/**
 * Lets a test replace the configuration in src/config/ticketing.ts. The decisions (derive) are still the real ones.
 * The replacement is read when the module runs, so the file is translated only once for all tests.
 */
const START = 'export const ticketing: TicketingConfig = ';
const replaceTicketing = {
  name: 'test-ticketing',
  enforce: 'pre',
  transform(code, id) {
    if (!id.endsWith('/src/config/ticketing.ts')) return null;
    if (!code.includes(START)) throw new Error(`unit-tests/load-site.mjs: "${START}" not found in ${id}`);
    return code.replace(START, `${START}globalThis.testTicketing ?? `);
  },
};

const vite = await createServer({
  root: ROOT,
  // Without vite.config.ts, because its React plugin prepares a cache in node_modules/. The test files run at the
  // same time and would write it over each other. Translating JSX is all that is needed from it here.
  configFile: false,
  esbuild: { jsx: 'automatic' },
  logLevel: 'error',
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  plugins: [replaceTicketing],
});
after(() => vite.close());
const { runner } = vite.environments.ssr;

export async function loadSite({ data, ticketing = null } = {}) {
  globalThis.testTicketing = ticketing;
  runner.clearCache();
  const load = (file) => runner.import('/' + file);
  const anniversary = await load('src/data/anniversary.ts');
  data?.(anniversary);
  return {
    load,
    data: anniversary,
    render: async (file, name, props) => renderToStaticMarkup(createElement((await load(file))[name], props)),
  };
}

/** What a reader sees: the HTML without tags, with single spaces. */
export const text = (html) => html.replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

/* ---------- ticketing configurations ---------- */

/** Everything an organiser has to fill in before tickets can be sold. Copy it and spoil one thing. */
export const onSale = {
  provider: 'luma',
  status: 'onSale',
  eventUrl: 'https://luma.com/test-event',
  eventId: 'evt-TEST1',
  checkoutMode: 'embedded',
  ticketTypes: [
    { id: 'ttyp-A', name: 'Weekend', price: { amount: 100, currency: 'EUR' }, includes: ['All days', 'Dinner'] },
    { id: 'ttyp-B', name: 'Child', price: null, includes: [] },
  ],
  memberTicketsApproved: false,
  sellerLegalName: 'Test Seller Ltd.',
  termsUrl: 'https://example.org/terms',
  refundPolicyUrl: 'https://example.org/refunds',
  privacyPolicyUrl: 'https://example.org/privacy',
  contactEmail: 'test@example.org',
  approvals: { sellerOfRecord: true, stripeAccount: true, vatAndInvoicing: true, pricesAndCategories: true, refundAndTerms: true, privacy: true },
  soon: { title: 'Tickets on sale soon', text: 'Prices open here later.' },
};

/** The usual state before sales start: nothing is filled in yet. */
export const comingSoon = {
  ...onSale,
  status: 'comingSoon',
  eventUrl: null,
  eventId: null,
  ticketTypes: [],
  sellerLegalName: null,
  termsUrl: null,
  refundPolicyUrl: null,
  privacyPolicyUrl: null,
  approvals: { ...onSale.approvals, stripeAccount: false },
};
