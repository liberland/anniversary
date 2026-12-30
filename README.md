# Liberland 12th Anniversary 2027

Event website for the Liberland 12th Anniversary, planned for **9–12 April 2027** (provisional) at **Ark Village,
Mirni Dunav 3, 25260 Apatin, Serbia**. Address: **https://anniversary.ll.land/**.

- **Design:** "Liberland XII" in the national colours: rich black and flag gold (`#F1C823`, as on liberland.org),
  with white reading sections. One screen typeface throughout: Plus Jakarta Sans (variable, self-hosted), the same as
  ark.ll.land. All styling is in
  `src/styles/anniversary.css` (breakpoints ≤1100px and ≤640px).
- **Motion:** a one-time gold confetti burst over the hero (`Confetti.tsx`), the Ark Village lodge in a gilded arch
  with a slowly circling gold border and Ken Burns zoom, twinkling glints, a gold ticker (`Ticker.tsx`), numbers that
  count up (`CountUp.tsx`), scroll reveals for text and photographs (`src/lib/reveal.ts`), a sparkling gala section and sheen on
  the buttons. All of it is decorative and is switched off with `prefers-reduced-motion` or `site.motion: false`.
- **Stack:** Vite + React 18 + TypeScript, prerendered to static HTML and hydrated. No forms, no analytics,
  no cookies, no third-party requests. Fonts are self-hosted.
- **Home: https://anniversary.ll.land/.** This repository holds the site; `.github/workflows/deploy.yml` builds and publishes it on GitHub Pages on every push to `main`. liberlandlimited.com/anniversary/ only redirects here. See [DEPLOYMENT.md](DEPLOYMENT.md). Developer handoff for tickets and backend: [BACKEND.md](BACKEND.md).

## Page sequence

1. **Hero:** black and gold. On the left are the shield, "Liberland / 12th Anniversary" (gilded), the tagline,
   the dates and venue, the provisional note and one call to action. On the right is the Ark Village main lodge
   (ark.ll.land) in a gilded arch with the XII seal. Below it, a gold ticker repeats the key facts.
2. **Twelve years of Liberland:** three count-up numbers (12 years, 4 days, 2015), then the founding on 13 April 2015 beside a photograph of the President with guests.
3. **Join the Celebration (tickets):** a black and gold band with the dates and the ticket status. It shows "Tickets on sale soon" until the
   Luma checkout is activated ([TICKETING.md](TICKETING.md)).
4. **The celebration:** three editorial features:
   - ideas and conversation (talk with the flag),
   - friends old and new (community dinner),
   - a wide Danube image (boat with the flag).
5. **The programme:** four day tabs (arrow keys, Home, End) and one schedule panel. Every item shows "Time TBC" and
   "Provisional".
6. **The people:** official round portraits of Vít Jedlička, Balázs Magyar and Jan Schlüter as featured community
   figures, then faces from the 2026 anniversary.
7. **Ark Village:** five photographs of the actual venue, the facilities, and the address bar.
8. **The anniversary gala:** an evening section with the 2026 Order of Merit ceremony photographs.
9. **Twelve years of history:** a compact timeline with the official badge. No invented archive photographs.
10. **Practical information:** address, directions, the Serbia/Gornja Siga notice, accommodation, travel and the FAQ.
11. **Final invitation:** the flag-on-the-beach photograph with the second ticket call-to-action.
12. **Footer:** with photo credits.

## How the site works

One page is built into plain HTML from a file of facts, and React then brings it to life in the browser.

**In:** `src/data/anniversary.ts` (dates, programme, people, photographs, texts), `src/config/ticketing.ts` (ticket sales),
the photographs in `public/images/`.
**Out:** `dist/`, a static site: one `index.html`, one style sheet, one script, fonts and photographs.

```text
npm run build
|
+-- 1. CHECK THE DATA                       [vite.config.ts → src/lib/validate.ts: validate]
|      event dates                          [checkEventDates]
|      programme, each session              [checkProgramme, checkSession]
|      people, photographs, address         [checkPeople, checkPhotos, checkSite]
|      tickets                              [src/config/ticketing-logic.ts: checkTicketing]
|      IF anything is wrong?
|         yes -> stop and list everything that has to be corrected
|
+-- 2. DESCRIBE THE PAGE                    [src/lib/head.ts: headTags]
|      title, search engines, link previews [metaTags]
|      page and venue as structured data    [webPage]
|      IF the dates are confirmed?
|         yes -> add the event as well      [anniversaryEvent, ticketOffers]
|
+-- 3. WORK OUT THE WORDING                 [src/lib/event.ts, src/lib/dates.ts]
|      "9–12 April 2027", weekdays, "· provisional", sessions that are not cancelled
|
+-- 4. DECIDE ABOUT TICKETS                 [src/config/ticketing-logic.ts: derive]
|      on sale, with a Luma event and every approval? -> ticketsLive
|      sold out or closed, with an event page?        -> ticketsEnded
|      otherwise                                      -> "Tickets on sale soon"
|
+-- 5. RENDER THE PAGE                      [scripts/prerender.mjs → src/App.tsx]
       the bar at the top                   [Nav]
       the sections, in the order below     [Hero, Ticker, About, Tickets, …, Register]
       for each photograph:                 [src/lib/photo.ts: resolve, Photo.tsx]
          IF cleared? yes -> show it   no -> leave it out, without an empty frame
       the footer                           [Footer]

IN THE BROWSER                              [src/main.tsx]
|
+-- the page is already there; React takes over the same HTML
+-- IF motion is allowed?                   [src/lib/motion.ts: motionOK]
|      confetti once, numbers count up, sections fade in   [Confetti, CountUp, useScrollReveal]
+-- the visitor
|      opens the menu                       [Nav]
|      picks a day                          [Programme]
|      filters people                       [People, only with more than one status in use]
|      opens a question                     [Visit]
+-- IF ticketsLive?
       load Luma's checkout script once     [src/lib/luma.ts: useLumaCheckout]
       show the bar at the bottom on phones [StickyTickets]
       a click on any ticket button         [TicketButton]
          script works?  yes -> Luma's checkout over the page
                         no  -> the event page on Luma
```

**Decisions**

- **Provisional until confirmed.** Dates, sessions and people each have a status, and the cautious wording is the
  default. A date that is only planned is never published to search engines as an event.
- **The build refuses instead of guessing.** Whoever edits the data gets a list of what to correct, and the version
  online stays as it was.
- **One place decides about tickets.** Buttons never look at the configuration themselves, they use `ticketsLive` and
  `ticketsEnded`, so the page cannot offer tickets in one section and "soon" in another.
- **The HTML is complete before any script runs.** The page can be read without JavaScript, and motion only adds to it.
- **Dates are counted in UTC,** so the weekday is the same for every visitor.

## Everything editable is in `src/data/anniversary.ts`

The file is commented for non-programmers. After an edit, run `npm run build`. If a value is mistyped, the build
stops with a plain-English message (`src/lib/validate.ts`).

| To… | Change |
| --- | --- |
| Confirm the dates | Set `event.dates.status: 'confirmed'`. This removes every "Provisional dates" tag and publishes `schema.org/Event` data |
| Move the dates | `event.dates.start` / `end` (ISO). Weekdays, "9–12 April 2027", and the 13 April footnote are computed |
| Set session times | Each session's `start` / `end` (`'14:00'`). `null` shows "Time TBC" |
| Confirm a session | `status: 'confirmed'`. `'cancelled'` hides it |
| Name a speaker on a session | Add the person's id to `speakerIds`. Their status must be `'speaker'`, or the build refuses |
| Confirm a person | `status: 'speaker'` or `'guest'`, **only with written confirmation for 2027** |
| Add a person | Add an entry to `people`. With `portrait: null` the person is shown as a typographic profile (never an empty frame) |
| Open ticket sales | `src/config/ticketing.ts`: the 2027 Luma event, ticket types, seller, policy links and approvals. See [TICKETING.md](TICKETING.md) |
| Add or swap a photograph | Add its source to `scripts/photos.py`, run `python3 scripts/photos.py --publish <name>`, then reference it in `photos` (see [ASSETS.md](ASSETS.md)) |
| Withdraw a photograph | Add `cleared: false` to its entry in `photos`, or set `portrait: null` for a person. It disappears and the layout closes up around it. Delete its files from `public/images/` as well, otherwise they can still be opened at their own address |
| Allow search indexing | `site.indexable: true` (at launch) |

The historical founding date (`event.founding.date`, 13 April 2015) is a separate fact from the event dates, and
the build refuses any change to it.

## Photographs

All 19 photographs are real, local and credited. Sources and reuse status are in [ASSETS.md](ASSETS.md).

- **No placeholder state.** A photo component renders nothing when its photo is not cleared, and its section
  recomposes around the photos that remain.
- **Build checks.** The build refuses a missing file, a missing source or credit, and the same photograph used twice.
- **Test checks.** `npm test` audits the rendered page for placeholder wording, empty frames, broken images and
  repeated photos.

## Commands

```bash
npm install
```
```bash
npm run dev            # http://localhost:5173/
```
```bash
npm run build          # typecheck + validate data + build + prerender → dist/
```
```bash
npm run test:unit      # unit tests, about a second, no build and no browser needed
```
```bash
npm test               # end-to-end checks against dist/ (Playwright + Chromium)
```
```bash
npm run test:tickets   # live-sales mechanics with a fake fixture event (see TICKETING.md)
```
```bash
npm test -- --shots    # also writes full-page screenshots (375/768/1440) to tests/screenshots/
```
```bash
node scripts/og-image.mjs   # regenerate public/og-image.jpg after changing dates (then build again)
```

## Tests

There are three sets. The first one is quick enough to run after every change, the other two before publishing something
bigger.

| Command | What it uses | What it is for |
| --- | --- | --- |
| `npm run test:unit` | the source files, in Node | The rules: dates, checks of the data, when tickets may be sold, what is shown in which situation |
| `npm test` | the finished `dist/`, in a browser | What visitors see and do: layout, keyboard, menu, motion |
| `npm run test:tickets` | a build with an invented event, in a browser | Buying tickets through Luma |

GitHub runs the unit tests and the type check on every pull request and every push to `main`
(`.github/workflows/test.yml`). A failed test does not stop the deployment, which is a separate workflow.

### Unit tests

| File | What it checks |
| --- | --- |
| `unit-tests/dates.test.mjs` | Dates and ranges as text, weekdays, Roman numerals, wording that changes when the dates are confirmed |
| `unit-tests/validate.test.mjs` | Each mistake in the data gives its own message, and the data in the repository has none |
| `unit-tests/ticketing.test.mjs` | Tickets are sold only with every approval, policy and a Luma event that is not the one of 2026. Prices |
| `unit-tests/head.test.mjs` | Search engines and link previews: no event with provisional dates, no speaker who has not confirmed, safe characters |
| `unit-tests/page.test.mjs` | The page before the sale, during it, sold out, confirmed and without photographs. Links, ids, programme, people, photo credits |
| `unit-tests/photos.test.mjs` | A photograph can be withdrawn as described above, and `scripts/photos.py` finds the ones that are shown |

`unit-tests/load-site.mjs` is the helper that loads the site with changed data; its header shows how to use it. Each test
sets the facts it depends on, so **editing `anniversary.ts` or `ticketing.ts` does not break the tests**, unless the new
data is wrong.

**Not covered by the unit tests:** clicking, scrolling, motion and Luma's script (the browser tests do that), how the page
looks, downloading and resizing in `scripts/photos.py`, `scripts/og-image.mjs`, and whether the facts are true.

### Browser tests

`npm test` checks the following:
- **Layout:** no horizontal overflow from 320 to 2560 px, the hero title fits, and controls are large enough.
- **Mobile menu:** it opens, Escape closes it, focus returns, and choosing a link closes it.
- **Structure:** one `h1`, no skipped heading levels, labelled sections, every anchor has a target, every image has `alt` and loads, and `noopener` on external links.
- **Network:** no console errors, no failed requests, no third-party requests, the hero photograph downloaded only once.
- **Keyboard:** programme tabs (arrows, Home, End, roving tabindex), the FAQ accordion, faces filter chips, the skip link, and the yellow focus ring.
- **Reduced motion:** every animation stops.
- **Content integrity:** founding 13 April 2015 versus event 9–12 April 2027, Tuesday 13 April 2027, the address, the Serbia/Gornja Siga notice, "Tickets on sale soon" with no checkout widget or Luma script, no prices, scarcity or forms, nobody marked as a confirmed speaker or guest, no `Event` structured data while dates are provisional, and the venue in `RS`.
- **Zero placeholders:** no IMG-/P- codes or placeholder wording, no empty frames, at least 18 distinct photographs, none repeated, and captions present.
- **Hero size:** headline ≤64px at 1440px and 34–42px at 375px, and the hero fits within 85% of a 900px viewport.

## Motion

- The XII seal's text ring turns once per 240 s.
- Text and photographs fade in once, when they are scrolled into view (`src/lib/reveal.ts`).
- The programme panel and FAQ answers fade in.

All of it stops under `prefers-reduced-motion` or with `site.motion: false`. There is no audio.
