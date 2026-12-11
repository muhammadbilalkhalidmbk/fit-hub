import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { withLock } from '../../src/utils/lock.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

describe('withLock (race condition protection)', () => {
  it('returns the value produced by the task', async () => {
    assert.equal(await withLock('k-value', async () => 42), 42);
  });

  it('runs tasks with the same key one after another', async () => {
    const events = [];
    const task = (name, delay) => async () => {
      events.push(`${name}:start`);
      await sleep(delay);
      events.push(`${name}:end`);
    };
    await Promise.all([withLock('k-order', task('a', 30)), withLock('k-order', task('b', 1)), withLock('k-order', task('c', 1))]);
    assert.deepEqual(events, ['a:start', 'a:end', 'b:start', 'b:end', 'c:start', 'c:end']);
  });

  it('prevents a check-then-create race (only one of two identical requests wins)', async () => {
    const created = [];
    const createOnce = () =>
      withLock('k-race', async () => {
        const exists = created.length > 0;
        await sleep(5); // the gap in which a second request would normally slip in
        if (exists) throw new Error('duplicate');
        created.push('row');
      });
    const results = await Promise.allSettled([createOnce(), createOnce()]);
    assert.equal(created.length, 1);
    assert.deepEqual(results.map((r) => r.status).sort(), ['fulfilled', 'rejected']);
  });

  it('lets different keys run at the same time', async () => {
    const events = [];
    await Promise.all([
      withLock('k-x', async () => { events.push('x:start'); await sleep(20); events.push('x:end'); }),
      withLock('k-y', async () => { events.push('y:start'); await sleep(1); events.push('y:end'); }),
    ]);
    assert.deepEqual(events.slice(0, 2), ['x:start', 'y:start']);
  });

  it('keeps going after a task fails and reports the failure to its own caller', async () => {
    await assert.rejects(withLock('k-fail', async () => { throw new Error('boom'); }), /boom/);
    assert.equal(await withLock('k-fail', async () => 'next'), 'next');
  });
});
