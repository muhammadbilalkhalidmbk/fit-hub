import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ApiError } from '../../src/utils/ApiError.js';

describe('ApiError', () => {
  const cases = [
    ['badRequest', 400, 'custom'],
    ['unauthorized', 401, 'Please log in to continue'],
    ['forbidden', 403, 'You do not have permission to do that'],
    ['notFound', 404, 'Resource not found'],
    ['conflict', 409, 'custom'],
  ];

  for (const [factory, status, defaultMessage] of cases) {
    it(`${factory}() builds a ${status} error`, () => {
      const error = defaultMessage === 'custom' ? ApiError[factory]('custom') : ApiError[factory]();
      assert.equal(error.statusCode, status);
      assert.equal(error.message, defaultMessage);
      assert.ok(error instanceof Error);
    });
  }

  it('keeps the field error map for form validation', () => {
    const error = ApiError.badRequest('Fix the form', { email: 'Taken' });
    assert.deepEqual(error.errors, { email: 'Taken' });
  });

  it('allows any status code through the constructor', () => {
    assert.equal(new ApiError(503, 'down').statusCode, 503);
  });
});
