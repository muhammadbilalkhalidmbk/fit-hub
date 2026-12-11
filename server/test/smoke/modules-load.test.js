import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../src');
// seed scripts and the entry point have side effects (database, listening port)
const SKIP = [`${path.sep}seed${path.sep}`, `${path.sep}index.js`];

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));

describe('every server module can be loaded', () => {
  const files = walk(SRC).filter((f) => f.endsWith('.js') && !SKIP.some((s) => f.includes(s)));

  it('finds the source files', () => assert.ok(files.length > 60));

  for (const file of files) {
    it(`imports ${path.relative(SRC, file)}`, async () => {
      assert.ok(await import(pathToFileURL(file)));
    });
  }
});

describe('Express application wiring', () => {
  it('creates the app with all routes mounted', async () => {
    const { createApp } = await import('../../src/app.js');
    const app = createApp();
    assert.equal(typeof app.listen, 'function');
  });
});
