import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ContractViolationError,
  InvariantError,
  PostconditionError,
  PreconditionError,
  ensures,
  invariant,
  requires,
} from '../../src/utils/contracts.js';

describe('contracts (design by contract helpers)', () => {
  describe('requires (precondition)', () => {
    it('returns quietly when the condition holds', () => {
      assert.equal(requires(true, 'never shown'), undefined);
    });

    it('throws a PreconditionError when the condition is false', () => {
      assert.throws(() => requires(false, 'cart must not be empty'), PreconditionError);
    });

    it('treats falsy values such as 0, "" and undefined as violations', () => {
      for (const falsy of [0, '', undefined, null, NaN]) {
        assert.throws(() => requires(falsy, 'bad'), PreconditionError);
      }
    });

    it('puts the caller supplied message in the error', () => {
      assert.throws(() => requires(false, 'cart must not be empty'), /cart must not be empty/);
    });
  });

  describe('ensures (postcondition)', () => {
    it('throws a PostconditionError when the condition is false', () => {
      assert.throws(() => ensures(false, 'total >= 0'), PostconditionError);
    });

    it('returns quietly when the condition holds', () => {
      assert.equal(ensures(1 + 1 === 2, 'arithmetic works'), undefined);
    });
  });

  describe('invariant', () => {
    it('throws an InvariantError when the condition is false', () => {
      assert.throws(() => invariant(false, 'stock never negative'), InvariantError);
    });
  });

  describe('error hierarchy', () => {
    it('every contract error is a ContractViolationError and an Error', () => {
      for (const ErrorType of [PreconditionError, PostconditionError, InvariantError]) {
        const error = new ErrorType('x');
        assert.ok(error instanceof ContractViolationError);
        assert.ok(error instanceof Error);
      }
    });

    it('exposes which kind of contract was broken', () => {
      assert.equal(new PreconditionError('x').kind, 'precondition');
      assert.equal(new PostconditionError('x').kind, 'postcondition');
      assert.equal(new InvariantError('x').kind, 'invariant');
    });

    it('uses a readable error name', () => {
      assert.equal(new PreconditionError('x').name, 'PreconditionError');
    });
  });
});
