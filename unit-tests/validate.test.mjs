// Tests of src/lib/validate.ts: mistakes in the data stop the build with a message an organiser can understand.
// Run: npm run test:unit
//
// Each test makes one mistake in otherwise correct data. A check that never complains looks the same as a check that
// works, so every one of them has to be seen complaining.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROOT, loadSite, comingSoon } from './load-site.mjs';

/** The list of problems the build would report after the given change. */
async function problemsAfter(change, root = ROOT) {
  const { load } = await loadSite({ data: change });
  const { validate } = await load('src/lib/validate.ts');
  try {
    validate(root);
    return [];
  } catch (error) {
    const [heading, ...problems] = error.message.split('\n  - ');
    assert.equal(heading, 'src/data/anniversary.ts has problems:');
    return problems;
  }
}

/** One mistake has to give exactly one message, so that it does not bury the reader in others. */
const reports = (name, change, expected) => test(name, async () => {
  const problems = await problemsAfter(change);
  assert.equal(problems.length, 1, problems.join('\n') || 'nothing was reported');
  assert.match(problems[0], expected);
});

test('the data in the repository is correct', async () => {
  // Fails when somebody commits data that would not build.
  assert.deepEqual(await problemsAfter(), []);
});

test('all mistakes are reported at once', async () => {
  const problems = await problemsAfter(({ event, site, people }) => {
    event.contact.email = 'nobody';
    site.url = 'http://example.org';
    people[0].status = 'maybe';
  });
  assert.equal(problems.length, 3);
});

/* ---------- dates ---------- */

test('a date that does not exist, or in another format', async () => {
  // Not "exactly one message": such a date is of course not a day of the programme either.
  for (const date of ['2027-13-45', '10 April 2027']) {
    const problems = await problemsAfter(({ gala }) => { gala.date = date; });
    assert.ok(problems.includes(`gala.date must be a real date like 2027-04-09 (got "${date}")`), date);
  }
});
test('an end before the start', async () => {
  const problems = await problemsAfter(({ event }) => {
    [event.dates.start, event.dates.end] = [event.dates.end, event.dates.start];
  });
  assert.ok(problems.includes('event.dates.end is before event.dates.start'));
});
reports('an unknown status of the dates', ({ event }) => { event.dates.status = 'sure'; }, /event\.dates\.status must be 'provisional' or 'confirmed'/);
reports('a changed day of the founding', ({ event }) => { event.founding.date = '2015-04-14'; }, /historical founding \(2015-04-13\); do not change it/);

/* ---------- programme ---------- */

reports('a day of the programme outside the event', ({ event, programme }) => {
  programme.days.push({ date: '2030-01-01', title: 'Late', lead: '', sessions: [] });
}, /\(2030-01-01\) is outside the event dates/);
reports('a day of the programme that is not a date', ({ programme }) => {
  programme.days.push({ date: 'Friday', title: 'Late', lead: '', sessions: [] });
}, /date must look like 2027-04-09/);
reports('a gala on a day without a programme', ({ gala }) => { gala.date = '2030-01-01'; }, /gala\.date \(2030-01-01\) is not one of the programme days/);
reports('an opening day that does not exist', ({ programme }) => { programme.initialDay = programme.days.length; }, /programme\.initialDay/);

/** Changes the second session of the first day, to see that the message leads to the right place. */
const session = (change) => ({ programme }) => Object.assign(programme.days[0].sessions[1], { title: 'Talk' }, change);
reports('an unknown status of a session', session({ status: 'sure' }), /^programme day 1, session 2 \("Talk"\): status must be/);
reports('a time without minutes', session({ start: '9' }), /times must look like 09:30/);
reports('a time after midnight written as 24:30', session({ start: '24:30' }), /times must look like 09:30/);
reports('an end without a start', session({ start: null, end: '10:00' }), /an end time needs a start time/);

/* ---------- people ---------- */

reports('a speaker who is not in the list of people', session({ speakerIds: ['nobody'] }), /speaker id nobody is not in people/);
reports('a speaker who has not confirmed', ({ people, programme }) => {
  // The most important check here: nobody may be announced as a speaker without having agreed.
  Object.assign(people[0], { id: 'x', name: 'Test Person', status: 'pending' });
  programme.days[0].sessions[0].speakerIds = ['x'];
}, /Test Person is listed as a speaker but their status is 'pending', not 'speaker'/);
test('a confirmed speaker is accepted', async () => {
  assert.deepEqual(await problemsAfter(({ people, programme }) => {
    people[0].status = 'speaker';
    programme.days[0].sessions[0].speakerIds = [people[0].id];
  }), []);
});
reports('two people with the same id', ({ people }) => { people.push({ ...people[0], portrait: null }); }, /people: duplicate id/);
reports('an unknown status of a person', ({ people }) => { people[0].status = 'maybe'; }, /status must be 'speaker', 'guest', 'featured' or 'pending'/);

/* ---------- photographs ---------- */

reports('a photograph without a description', ({ photos }) => { photos.lodge.alt = ''; }, /alt text is required/);
reports('a photograph without a source', ({ photos }) => { photos.lodge.source = ''; }, /source URL is required/);
reports('a photograph without a credit', ({ photos }) => { photos.lodge.credit = ''; }, /a credit is required/);
reports('a photograph in a size that was not made', ({ photos }) => { photos.lodge.widths.push(9999); }, /-9999\.webp is missing \(run: python3/);
reports('the same photograph twice', ({ photos, people }) => { photos.again = { ...people[0].portrait }; }, /the same photograph is used twice/);
test('a photograph that is not shown needs neither the file nor a credit', async () => {
  // It may wait in the data for a permission.
  assert.deepEqual(await problemsAfter(({ photos }) => {
    Object.assign(photos.lodge, { cleared: false, file: 'not-here', credit: '' });
  }), []);
});
test('photographs are looked for in the given folder', async () => {
  const problems = await problemsAfter(undefined, '/nowhere');
  assert.ok(problems.length > 0 && problems.every((problem) => problem.includes('is missing')));
});

/* ---------- the rest ---------- */

reports('an address of the site without the slash at the end', ({ site }) => { site.url = 'https://example.org'; }, /site\.url must be https/);
reports('a mistyped e-mail', ({ event }) => { event.contact.email = 'a@example'; }, /does not look like an email address/);
reports('no questions', ({ faq }) => { faq.length = 0; }, /faq is empty/);

test('mistakes in ticketing stop the build too', async () => {
  const { load } = await loadSite({ ticketing: { ...comingSoon, status: 'maybe' } });
  const { validate } = await load('src/lib/validate.ts');
  assert.throws(() => validate(ROOT), /ticketing\.status is not a known value/);
});
