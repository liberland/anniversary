// Tests of src/config/ticketing-logic.ts: when tickets may be sold, and what the build refuses.
// Run: npm run test:unit
//
// A mistake here costs real money: tickets sold without a refund policy, or for last year's event.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSite, onSale, comingSoon } from './load-site.mjs';

const { load } = await loadSite();
const { derive, formatPrice, BLOCKED_EVENTS } = await load('src/config/ticketing-logic.ts');

const problems = (change, base = onSale) => derive({ ...base, ...change }).validateTicketing();

/* ---------- may tickets be sold? ---------- */

test('tickets are sold when everything is filled in and approved', () => {
  const state = derive(onSale);
  assert.equal(state.ticketsLive, true);
  assert.equal(state.ticketsEnded, false);
  assert.equal(state.ticketLabel, 'Get tickets');
  assert.deepEqual(state.validateTicketing(), []);
});

test('one missing thing is enough not to sell', () => {
  const missing = [{ status: 'comingSoon' }, { eventUrl: null }, { eventId: null }, { provider: 'external' }];
  for (const change of missing) assert.equal(derive({ ...onSale, ...change }).ticketsLive, false, JSON.stringify(change));
  // Every approval on its own: five out of six must not pass.
  for (const name of Object.keys(onSale.approvals)) {
    const state = derive({ ...onSale, approvals: { ...onSale.approvals, [name]: false } });
    assert.equal(state.ticketsLive, false, name);
    assert.equal(state.ticketLabel, 'Tickets');
  }
});

test('after the sale the event page is offered, if there is one', () => {
  for (const status of ['soldOut', 'closed']) {
    assert.equal(derive({ ...onSale, status }).ticketsEnded, true, status);
    assert.equal(derive({ ...onSale, status }).ticketsLive, false, status);
    assert.equal(derive({ ...onSale, status, eventUrl: null }).ticketsEnded, false, status);
  }
});

/* ---------- what the build refuses ---------- */

test('before the sale nothing has to be filled in', () => {
  assert.deepEqual(problems({}, comingSoon), []);
});

test('selling without an approval is refused, and the missing one is named', () => {
  const approvals = { ...onSale.approvals, privacy: false, stripeAccount: false };
  assert.deepEqual(problems({ approvals }), ["ticketing.status is 'onSale' but these approvals are not given: stripeAccount, privacy"]);
});

test('selling without the seller or a policy is refused', () => {
  for (const field of ['sellerLegalName', 'termsUrl', 'refundPolicyUrl', 'privacyPolicyUrl', 'eventUrl'])
    assert.deepEqual(problems({ [field]: null }), [`ticketing.status is 'onSale' but ticketing.${field} is empty`]);
});

test('the event of 2026 is refused', () => {
  // It still exists on Luma, and its address is the easiest one to copy by mistake.
  assert.match(problems({ eventId: BLOCKED_EVENTS.ids[0] }).join(), /is the 2026 anniversary event/);
  assert.match(problems({ eventUrl: 'https://luma.com/liberland_anniversary' }).join(), /is the 2026 anniversary page/);
  assert.match(problems({ eventUrl: 'https://luma.com/liberland_anniversary/' }).join(), /is the 2026 anniversary page/);
});

test('an address or an id that is not from Luma is refused', () => {
  assert.match(problems({ eventUrl: 'https://luma.example.org/x' }).join(), /must be the https:\/\/luma\.com/);
  assert.match(problems({ eventId: '12345' }).join(), /must look like evt-/);
  assert.deepEqual(problems({ eventUrl: 'https://lu.ma/x' }), []); // Luma's older address
});

test('mistakes in the ticket types are refused', () => {
  const [ticket] = onSale.ticketTypes;
  const withTicket = (change) => problems({ ticketTypes: [{ ...ticket, ...change }] }).join();
  assert.match(withTicket({ id: 'A' }), /id must be the Luma ticket type ID/);
  assert.match(withTicket({ name: '' }), /a ticket type has no name/);
  assert.match(withTicket({ price: { amount: -1, currency: 'EUR' } }), /price needs an amount/);
  assert.match(withTicket({ price: { amount: NaN, currency: 'EUR' } }), /price needs an amount/);
  assert.match(withTicket({ price: { amount: 10, currency: '€' } }), /3-letter currency/);
  assert.match(problems({ ticketTypes: [ticket, ticket] }).join(), /duplicate id/);
  assert.match(problems({ ticketTypes: [ticket] }, comingSoon).join(), /ticket types are listed but ticketing\.eventId is empty/);
});

test('a member ticket needs its own approval', () => {
  const ticketTypes = [{ ...onSale.ticketTypes[0], name: 'Member weekend' }];
  assert.deepEqual(problems({ ticketTypes }), ['a member ticket is listed but memberTicketsApproved is false']);
  assert.deepEqual(problems({ ticketTypes, memberTicketsApproved: true }), []);
});

test('policies must be on a secure address, even before the sale', () => {
  assert.deepEqual(problems({ termsUrl: 'http://example.org' }, comingSoon), ['ticketing.termsUrl must start with https://']);
});

/* ---------- prices ---------- */

test('a price shows cents only when there are any', () => {
  assert.equal(formatPrice({ amount: 100, currency: 'EUR' }), '€100');
  assert.equal(formatPrice({ amount: 250.5, currency: 'EUR' }), '€250.50');
  assert.equal(formatPrice({ amount: 0, currency: 'EUR' }), '€0');
  assert.equal(formatPrice(null), 'Free');
});
