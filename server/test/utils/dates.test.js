import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PreconditionError } from '../../src/utils/contracts.js';
import { addDays, addMonths, dayKey, dayRange, isDayKey, membershipEnd, weekStart } from '../../src/utils/dates.js';

const ymd = (date) => dayKey(date);

describe('addMonths', () => {
  it('adds whole calendar months', () => {
    assert.equal(ymd(addMonths(new Date(2026, 0, 15), 3)), '2026-04-15');
  });

  it('clamps 31 January + 1 month to the end of February (non-leap year)', () => {
    assert.equal(ymd(addMonths(new Date(2026, 0, 31), 1)), '2026-02-28');
  });

  it('clamps to 29 February in a leap year', () => {
    assert.equal(ymd(addMonths(new Date(2028, 0, 31), 1)), '2028-02-29');
  });

  it('rolls over the year boundary', () => {
    assert.equal(ymd(addMonths(new Date(2026, 10, 30), 3)), '2027-02-28');
  });

  it('does not change the date it was given', () => {
    const start = new Date(2026, 0, 31);
    addMonths(start, 1);
    assert.equal(ymd(start), '2026-01-31');
  });
});

describe('membershipEnd (precondition and postcondition)', () => {
  it('ends after it starts', () => {
    const start = new Date(2026, 5, 1);
    assert.ok(membershipEnd(start, 1) > start);
  });

  it('rejects zero, negative and fractional durations', () => {
    for (const months of [0, -1, 1.5]) {
      assert.throws(() => membershipEnd(new Date(), months), PreconditionError);
    }
  });
});

describe('day keys', () => {
  it('formats local dates with zero padding', () => {
    assert.equal(dayKey(new Date(2026, 2, 5)), '2026-03-05');
  });

  it('adds days across a month end', () => {
    assert.equal(addDays('2026-12-30', 3), '2027-01-02');
  });

  it('builds a range of consecutive days', () => {
    assert.deepEqual(dayRange('2026-12-30', 3), ['2026-12-30', '2026-12-31', '2027-01-01']);
  });

  it('finds the Monday of the week (Sunday belongs to the previous Monday)', () => {
    assert.equal(weekStart('2026-12-13'), '2026-12-07'); // Sunday
    assert.equal(weekStart('2026-12-07'), '2026-12-07'); // Monday
  });

  it('validates day key strings', () => {
    assert.equal(isDayKey('2026-12-11'), true);
    for (const bad of ['2026-1-1', '11-12-2026', '', null, 20261211]) assert.equal(isDayKey(bad), false);
  });
});

describe('startOfToday', () => {
  it('is midnight of the current day', async () => {
    const { startOfToday } = await import('../../src/utils/dates.js');
    const start = startOfToday();
    assert.deepEqual([start.getHours(), start.getMinutes(), start.getSeconds(), start.getMilliseconds()], [0, 0, 0, 0]);
    assert.equal(dayKey(start), dayKey(new Date()));
  });
});
