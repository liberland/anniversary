/* Ticketing logic shared by src/config/ticketing.ts (real configuration) and tests/fixtures/ticketing.ts
   (the State A test fixture, used only by `npm run test:tickets`, never in a deployed build). */

export type TicketingStatus = 'notConfigured' | 'comingSoon' | 'onSale' | 'soldOut' | 'closed';

export type TicketType = {
  /** Luma ticket type ID (ttyp-…), from the event's Registration tab → ticket → ⋯ → Copy Ticket Type ID. */
  id: string;
  /** Name exactly as configured in Luma. */
  name: string;
  /** Price exactly as configured in Luma (amount in major units, e.g. 150 for €150). null = free / not shown. */
  price: { amount: number; currency: string } | null;
  /** Organiser-approved inclusions (shown as a short list). */
  includes: string[];
  /** Conditions, e.g. "Members only — Luma asks for your member code at checkout". */
  conditions?: string;
  /** Only set when it is kept in sync with Luma; otherwise leave undefined and let checkout show availability. */
  availability?: string;
  /** Highlight as the principal ticket. */
  featured?: boolean;
};

export type TicketingConfig = {
  provider: 'luma' | 'pretix' | 'external';
  status: TicketingStatus;
  eventUrl: string | null;
  eventId: string | null;
  checkoutMode: 'embedded' | 'external';
  ticketTypes: TicketType[];
  memberTicketsApproved: boolean;
  sellerLegalName: string | null;
  termsUrl: string | null;
  refundPolicyUrl: string | null;
  privacyPolicyUrl: string | null;
  contactEmail: string;
  approvals: Record<'sellerOfRecord' | 'stripeAccount' | 'vatAndInvoicing' | 'pricesAndCategories' | 'refundAndTerms' | 'privacy', boolean>;
  soon: { title: string; text: string };
};

/* ---------- what follows from the configuration ---------- */

/** The 2026 event — must never be used as the 2027 checkout destination. */
export const BLOCKED_EVENTS = { ids: ['evt-QVtqQsnF7dmR7HU'], slugs: ['liberland_anniversary'] };

/** Decides what the page may offer. Everything about tickets on the page follows from these values. */
export function derive(ticketing: TicketingConfig) {
  const approved = Object.values(ticketing.approvals).every(Boolean);

  /** STATE A: real tickets can be bought. */
  const ticketsLive =
    ticketing.status === 'onSale' &&
    approved &&
    ticketing.provider === 'luma' &&
    !!ticketing.eventUrl &&
    !!ticketing.eventId;

  /** Sold out / closed, but a real event page exists (waitlist, information). */
  const ticketsEnded = (ticketing.status === 'soldOut' || ticketing.status === 'closed') && !!ticketing.eventUrl;

  const ticketLabel = ticketsLive ? 'Get tickets' : 'Tickets';

  return { approved, ticketsLive, ticketsEnded, ticketLabel, validateTicketing: () => checkTicketing(ticketing) };
}

/* ---------- build-time checks ----------
   Called from src/lib/validate.ts: a live state must be complete, genuine and approved. Each check returns a list
   of problems, empty when all is well. */

function checkTicketing(ticketing: TicketingConfig): string[] {
  return [
    ...checkLumaEvent(ticketing),
    ...checkTicketTypes(ticketing),
    ...(ticketing.status === 'onSale' ? checkReadyForSale(ticketing) : []),
    ...checkPolicyLinks(ticketing),
    ...checkMemberTickets(ticketing),
  ];
}

/** The event must be a Luma event, and not last year's. */
function checkLumaEvent({ status, provider, eventId, eventUrl }: TicketingConfig) {
  const problems: string[] = [];
  const lumaUrl = /^https:\/\/(luma\.com|lu\.ma)\/[A-Za-z0-9_\-/]+$/;
  if (!['notConfigured', 'comingSoon', 'onSale', 'soldOut', 'closed'].includes(status)) problems.push('ticketing.status is not a known value');
  if (eventId && !/^evt-[A-Za-z0-9]+$/.test(eventId)) problems.push('ticketing.eventId must look like evt-… (copy it from Luma)');
  if (eventUrl && provider === 'luma' && !lumaUrl.test(eventUrl)) problems.push('ticketing.eventUrl must be the https://luma.com/… event page');
  if (eventId && BLOCKED_EVENTS.ids.includes(eventId)) problems.push('ticketing.eventId is the 2026 anniversary event — create a 2027 event in Luma');
  if (eventUrl && BLOCKED_EVENTS.slugs.some((slug) => eventUrl.replace(/\/$/, '').endsWith('/' + slug))) problems.push('ticketing.eventUrl is the 2026 anniversary page — use the 2027 event');
  return problems;
}

function checkTicketTypes({ ticketTypes, eventId }: TicketingConfig) {
  const problems: string[] = [];
  const ids = new Set<string>();
  for (const { id, name, price } of ticketTypes) {
    if (!/^(ttyp|evtticktyp)-[A-Za-z0-9]+$/.test(id)) problems.push(`ticket "${name}": id must be the Luma ticket type ID (ttyp-…)`);
    if (ids.has(id)) problems.push(`ticket "${name}": duplicate id`);
    ids.add(id);
    // "not >= 0" rather than "< 0", so that NaN is refused as well.
    if (price && (!(price.amount >= 0) || !/^[A-Z]{3}$/.test(price.currency))) problems.push(`ticket "${name}": price needs an amount and a 3-letter currency (EUR)`);
    if (!name) problems.push('a ticket type has no name');
  }
  if (ticketTypes.length && !eventId) problems.push('ticket types are listed but ticketing.eventId is empty');
  return problems;
}

/** Selling needs every written approval and everything a buyer has to be told. */
function checkReadyForSale(ticketing: TicketingConfig) {
  const problems: string[] = [];
  const missing = Object.entries(ticketing.approvals).filter(([, given]) => !given).map(([name]) => name);
  if (missing.length) problems.push(`ticketing.status is 'onSale' but these approvals are not given: ${missing.join(', ')}`);
  for (const field of ['eventUrl', 'eventId', 'sellerLegalName', 'termsUrl', 'refundPolicyUrl', 'privacyPolicyUrl'] as const) {
    if (!ticketing[field]) problems.push(`ticketing.status is 'onSale' but ticketing.${field} is empty`);
  }
  return problems;
}

function checkPolicyLinks(ticketing: TicketingConfig) {
  const problems: string[] = [];
  for (const field of ['termsUrl', 'refundPolicyUrl', 'privacyPolicyUrl'] as const) {
    const url = ticketing[field];
    if (url && !/^https:\/\//.test(url)) problems.push(`ticketing.${field} must start with https://`);
  }
  return problems;
}

/** Recognised by the word "member" in the name. */
function checkMemberTickets({ ticketTypes, memberTicketsApproved }: TicketingConfig) {
  const listed = ticketTypes.some((type) => /member/i.test(type.name));
  return listed && !memberTicketsApproved ? ['a member ticket is listed but memberTicketsApproved is false'] : [];
}

/** "€100", "€250.50" (cents only when there are any), or "Free" without a price. */
export function formatPrice(price: TicketType['price']) {
  if (!price) return 'Free';
  const { amount, currency } = price;
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency, minimumFractionDigits: amount % 1 ? 2 : 0 }).format(amount);
}
