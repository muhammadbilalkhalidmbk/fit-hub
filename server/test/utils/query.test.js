import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { containsRegex, queryString } from '../../src/utils/query.js';

describe('containsRegex', () => {
  it('matches case-insensitively anywhere in the text', () => {
    assert.ok(containsRegex('whey').test('Gold Standard WHEY Protein'));
  });

  it('escapes regular expression characters typed by the user', () => {
    const regex = containsRegex('a.b(');
    assert.ok(regex.test('xa.b(y'));
    assert.equal(regex.test('axb('), false);
  });

  it('does not let a catastrophic pattern through', () => {
    assert.equal(containsRegex('(a+)+$').test('aaaaaaaaaaaaaaaaaaaaaaaa!'), false);
  });
});

describe('queryString', () => {
  it('trims valid strings', () => assert.equal(queryString('  gym '), 'gym'));
  it('ignores empty or blank strings', () => {
    assert.equal(queryString(''), undefined);
    assert.equal(queryString('   '), undefined);
  });
  it('ignores arrays and objects sent as repeated query parameters', () => {
    assert.equal(queryString(['a', 'b']), undefined);
    assert.equal(queryString({ $ne: '' }), undefined);
    assert.equal(queryString(undefined), undefined);
  });
});
