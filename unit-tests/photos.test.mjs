// Tests of how photographs are published and withdrawn: the entries in src/data/anniversary.ts and scripts/photos.py.
// Run: npm run test:unit
//
// Withdrawing has to work at the first attempt, because it may be done for somebody who does not want to be shown.
// What the page then looks like is tested in page.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import ts from 'typescript';
import { ROOT, loadSite } from './load-site.mjs';

const FILE = 'src/data/anniversary.ts';
const source = readFileSync(join(ROOT, FILE), 'utf8');

/** The data file with `cleared: false` added to one photograph, the way an organiser would do it by hand. */
const withdraw = (name) => {
  const changed = source.replace(new RegExp(`(\\bf\\('${name}'[^{]*\\{)`), '$1 cleared: false,');
  assert.notEqual(changed, source, `${name} is written as f('${name}', …, { … })`);
  return changed;
};

const { data } = await loadSite();
const entries = Object.values(data.photos);
const shown = [...entries, ...data.people.map((person) => person.portrait)].filter((photo) => photo?.cleared).map((photo) => photo.file);

/* ---------- withdrawing ---------- */

/** Messages of the TypeScript compiler about the given version of the data file. The build stops on any of them. */
function typeErrors(text) {
  const options = { strict: true, noEmit: true, target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, types: [] };
  const host = ts.createCompilerHost(options);
  const readFromDisk = host.getSourceFile;
  host.getSourceFile = (name, ...rest) => (name === 'data.ts' ? ts.createSourceFile(name, text, options.target) : readFromDisk(name, ...rest));
  const program = ts.createProgram(['data.ts'], options, host);
  return ts.getPreEmitDiagnostics(program).map((message) => ts.flattenDiagnosticMessageText(message.messageText, ' '));
}

test('the build accepts a withdrawn photograph', () => {
  // The unit tests ignore types elsewhere, so without this the page tests pass and the build still fails.
  assert.deepEqual(typeErrors(withdraw(entries[0].file)), []);
});

test('the build still refuses a mistyped entry', () => {
  // Shows that the test above can see an error at all.
  assert.equal(typeErrors(withdraw(entries[0].file).replace('cleared: false,', 'clearde: false,')).length, 1);
});

/* ---------- scripts/photos.py --publish --cleared ---------- */

/** The names the script would publish from the given data file. The image library is not needed for this, so it is faked. */
function foundByScript(text) {
  const root = mkdtempSync(join(tmpdir(), 'photos-'));
  try {
    mkdirSync(join(root, 'src/data'), { recursive: true });
    writeFileSync(join(root, FILE), text);
    const program = `
import json, sys, types
sys.dont_write_bytecode = True
sys.modules["PIL"] = types.SimpleNamespace(Image=None)
sys.path.insert(0, sys.argv[1])
import photos
photos.ROOT = sys.argv[2]
print(json.dumps(photos.cleared_in_config()))`;
    return spawnSync('python3', ['-c', program, join(ROOT, 'scripts'), root], { encoding: 'utf8' });
  } finally {
    rmSync(root, { recursive: true });
  }
}
// Everybody can run the other tests without Python; GitHub has it.
const python = { skip: spawnSync('python3', ['--version']).status === 0 ? false : 'python3 is not installed' };

test('the script finds exactly the photographs shown on the page', python, () => {
  const { stdout, stderr } = foundByScript(source);
  assert.deepEqual(JSON.parse(stdout || '[]').sort(), [...shown].sort(), stderr);
});

test('the script leaves out a withdrawn photograph, and only that one', python, () => {
  // The first, a middle and the last one: the search must not reach into a neighbouring entry.
  for (const { file } of [entries[0], entries[5], entries.at(-1)]) {
    const { stdout } = foundByScript(withdraw(file));
    assert.deepEqual(JSON.parse(stdout).sort(), shown.filter((name) => name !== file).sort());
  }
});

test('the script does not finish quietly when it finds nothing', python, () => {
  const { status, stderr } = foundByScript('export const photos = {};');
  assert.equal(status, 1);
  assert.match(stderr, /no photographs found/);
});
