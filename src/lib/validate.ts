/* Build-time checks on src/data/anniversary.ts, so organisers get a clear message instead of a broken page.
   Runs from vite.config.ts (Node), never in the browser.

   Each check returns a list of problems, empty when all is well. They are collected and shown together, so that
   somebody who made three mistakes does not have to build three times to find them. */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { event, faq, gala, people, photos, programme, site, type Photo, type Session } from '../data/anniversary';
import { validateTicketing } from '../config/ticketing';

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Stops the build with a list of everything that is wrong. root is the folder of the repository. */
export function validate(root: string) {
  const problems = [
    ...checkEventDates(),
    ...checkProgramme(),
    ...checkPeople(),
    ...validateTicketing(),
    ...checkPhotos(root),
    ...checkSite(),
  ];
  if (problems.length) throw new Error('src/data/anniversary.ts has problems:\n  - ' + problems.join('\n  - '));
}

function checkEventDates() {
  const problems: string[] = [];
  const { start, end, status } = event.dates;
  const dates = { 'event.founding.date': event.founding.date, 'event.dates.start': start, 'event.dates.end': end, 'gala.date': gala.date };

  for (const [name, date] of Object.entries(dates)) {
    if (!ISO.test(date) || Number.isNaN(Date.parse(date))) problems.push(`${name} must be a real date like 2027-04-09 (got "${date}")`);
  }
  // Dates written year first sort the same as text, so they can be compared directly.
  if (end < start) problems.push('event.dates.end is before event.dates.start');
  if (!['provisional', 'confirmed'].includes(status)) problems.push("event.dates.status must be 'provisional' or 'confirmed'");
  if (event.founding.date !== '2015-04-13') problems.push('event.founding.date is the historical founding (2015-04-13); do not change it');
  return problems;
}

function checkProgramme() {
  const problems: string[] = [];
  const { start, end } = event.dates;

  programme.days.forEach((day, i) => {
    if (!ISO.test(day.date)) problems.push(`programme day ${i + 1}: date must look like 2027-04-09`);
    else if (day.date < start || day.date > end) problems.push(`programme day ${i + 1} (${day.date}) is outside the event dates ${start} – ${end}`);

    day.sessions.forEach((session, j) => {
      const where = `programme day ${i + 1}, session ${j + 1} ("${session.title}")`;
      problems.push(...checkSession(session).map((problem) => `${where}: ${problem}`));
    });
  });

  if (programme.initialDay < 0 || programme.initialDay >= programme.days.length) problems.push('programme.initialDay must point at one of the days (0 = first)');
  if (!programme.days.some((day) => day.date === gala.date)) problems.push(`gala.date (${gala.date}) is not one of the programme days`);
  return problems;
}

function checkSession(session: Session) {
  const problems: string[] = [];
  if (!['proposed', 'confirmed', 'cancelled'].includes(session.status)) problems.push("status must be 'proposed', 'confirmed' or 'cancelled'");
  for (const time of [session.start, session.end]) {
    if (time !== null && !TIME.test(time)) problems.push('times must look like 09:30 or be null');
  }
  if (session.end && !session.start) problems.push('an end time needs a start time');

  // Naming somebody on a session is a public claim that they will speak, so it takes a confirmed speaker.
  for (const id of session.speakerIds) {
    const person = people.find((candidate) => candidate.id === id);
    if (!person) problems.push(`speaker id ${id} is not in people`);
    else if (person.status !== 'speaker') problems.push(`${person.name} is listed as a speaker but their status is '${person.status}', not 'speaker'`);
  }
  return problems;
}

function checkPeople() {
  const problems: string[] = [];
  const ids = new Set<string>();
  for (const person of people) {
    if (ids.has(person.id)) problems.push(`people: duplicate id ${person.id}`);
    ids.add(person.id);
    if (!['speaker', 'guest', 'featured', 'pending'].includes(person.status)) problems.push(`${person.name}: status must be 'speaker', 'guest', 'featured' or 'pending'`);
  }
  return problems;
}

function checkPhotos(root: string) {
  const problems: string[] = [];
  const allPhotos = [...Object.values(photos), ...people.map((person) => person.portrait)].filter((photo): photo is Photo => !!photo);

  for (const photo of allPhotos) {
    if (!photo.alt) problems.push(`photo ${photo.file}: alt text is required`);
    if (!photo.source) problems.push(`photo ${photo.file}: source URL is required (see ASSETS.md)`);
    if (!photo.cleared) continue; // not shown, so it needs neither the files nor a credit

    for (const width of photo.widths) {
      if (!existsSync(resolve(root, 'public/images', `${photo.file}-${width}.webp`)))
        problems.push(`photo ${photo.file}: public/images/${photo.file}-${width}.webp is missing (run: python3 scripts/photos.py --publish ${photo.file})`);
    }
    if (!photo.credit) problems.push(`photo ${photo.file}: a credit is required for published photographs`);
  }

  const files = allPhotos.map((photo) => photo.file);
  const usedTwice = files.filter((file, i) => files.indexOf(file) !== i);
  if (usedTwice.length) problems.push(`the same photograph is used twice: ${[...new Set(usedTwice)].join(', ')}`);
  return problems;
}

function checkSite() {
  const problems: string[] = [];
  if (!faq.length) problems.push('faq is empty');
  if (!/^https:\/\/.+\/$/.test(site.url)) problems.push('site.url must be https://… and end with /');
  if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(event.contact.email)) problems.push('event.contact.email does not look like an email address');
  return problems;
}
