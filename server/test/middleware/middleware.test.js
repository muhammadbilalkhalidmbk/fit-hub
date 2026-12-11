import assert from 'node:assert/strict';
import { afterEach, describe, it, mock } from 'node:test';
import mongoose from 'mongoose';
import { z } from 'zod';
import { requireMember } from '../../src/middleware/aiAccess.js';
import { isAdmin, loadUser, requireAuth, requireRole } from '../../src/middleware/auth.js';
import { errorHandler, notFound } from '../../src/middleware/error.js';
import { validate } from '../../src/middleware/validate.js';
import { User } from '../../src/models/User.js';
import { ApiError } from '../../src/utils/ApiError.js';
import { signToken } from '../../src/utils/token.js';

afterEach(() => mock.restoreAll());

const fakeRes = () => {
  const res = { statusCode: 200, body: null };
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (body) => { res.body = body; return res; };
  return res;
};

describe('requireAuth / requireRole / isAdmin', () => {
  it('requireAuth blocks anonymous requests with 401', () => {
    assert.throws(() => requireAuth({ user: null }, null, () => {}), (e) => e.statusCode === 401);
  });

  it('requireAuth lets a logged-in user through', () => {
    let called = false;
    requireAuth({ user: { role: 'customer' } }, null, () => { called = true; });
    assert.ok(called);
  });

  it('requireRole answers 401 without a user, 403 for the wrong role, and passes the right role', () => {
    const guard = requireRole('admin', 'seller');
    assert.throws(() => guard({ user: null }, null, () => {}), (e) => e.statusCode === 401);
    assert.throws(() => guard({ user: { role: 'customer' } }, null, () => {}), (e) => e.statusCode === 403);
    let passed = 0;
    guard({ user: { role: 'seller' } }, null, () => { passed += 1; });
    guard({ user: { role: 'admin' } }, null, () => { passed += 1; });
    assert.equal(passed, 2);
  });

  it('isAdmin only returns true for admins', () => {
    assert.equal(isAdmin({ user: { role: 'admin' } }), true);
    assert.equal(isAdmin({ user: { role: 'customer' } }), false);
    assert.equal(isAdmin({}), false);
  });
});

describe('loadUser', () => {
  const run = async (cookies) => {
    const req = { cookies };
    let nextCalled = false;
    await loadUser(req, null, () => { nextCalled = true; });
    assert.ok(nextCalled, 'loadUser must always call next');
    return req;
  };

  it('is anonymous without a cookie', async () => {
    assert.equal((await run({})).user, null);
  });

  it('is anonymous for a bad token', async () => {
    assert.equal((await run({ token: 'garbage' })).user, null);
  });

  it('attaches an active user for a valid token', async () => {
    const user = { _id: 'u1', isActive: true, passwordChangedAt: null };
    mock.method(User, 'findById', async () => user);
    assert.equal((await run({ token: signToken('u1') })).user, user);
  });

  it('ignores a deactivated user', async () => {
    mock.method(User, 'findById', async () => ({ isActive: false }));
    assert.equal((await run({ token: signToken('u1') })).user, null);
  });

  it('ignores tokens issued before the password was changed', async () => {
    mock.method(User, 'findById', async () => ({ isActive: true, passwordChangedAt: new Date(Date.now() + 60_000) }));
    assert.equal((await run({ token: signToken('u1') })).user, null);
  });

  it('is anonymous when the user no longer exists', async () => {
    mock.method(User, 'findById', async () => null);
    assert.equal((await run({ token: signToken('u1') })).user, null);
  });
});

describe('validate middleware', () => {
  const schema = z.object({ qty: z.coerce.number().int().min(1) });

  it('replaces the body with the parsed data', () => {
    const req = { body: { qty: '3' } };
    validate(schema)(req, null, () => {});
    assert.deepEqual(req.body, { qty: 3 });
  });

  it('puts parsed query values into validatedQuery, leaving req.query alone', () => {
    const req = { query: { qty: '2' } };
    validate(schema, 'query')(req, null, () => {});
    assert.deepEqual(req.validatedQuery, { qty: 2 });
    assert.deepEqual(req.query, { qty: '2' });
  });

  it('throws a 400 with a field map on invalid input', () => {
    assert.throws(
      () => validate(schema)({ body: { qty: 0 } }, null, () => {}),
      (error) => error.statusCode === 400 && typeof error.errors.qty === 'string',
    );
  });

  it('treats a missing body as an empty object', () => {
    assert.throws(() => validate(schema)({}, null, () => {}), (e) => e.statusCode === 400);
  });
});

describe('requireMember', () => {
  it('rejects guests with 401', () => {
    assert.throws(() => requireMember({ user: null }, null, () => {}), (e) => e.statusCode === 401);
  });

  it('rejects non-members with 403 and a MEMBERSHIP_REQUIRED code', () => {
    assert.throws(
      () => requireMember({ user: {}, aiTier: 'basic' }, null, () => {}),
      (e) => e.statusCode === 403 && e.errors.code === 'MEMBERSHIP_REQUIRED',
    );
  });

  it('accepts members', () => {
    let ok = false;
    requireMember({ user: {}, aiTier: 'member' }, null, () => { ok = true; });
    assert.ok(ok);
  });
});

describe('errorHandler (turns every error into a consistent JSON response)', () => {
  const handle = async (err, req = {}) => {
    mock.method(process.stderr, 'write', () => true); // keep expected 500 logs out of the test output
    const res = fakeRes();
    await errorHandler(err, req, res, () => {});
    return res;
  };

  it('keeps ApiError status, message and field errors', async () => {
    const res = await handle(ApiError.conflict('Taken', { email: 'Taken' }));
    assert.equal(res.statusCode, 409);
    assert.deepEqual(res.body, { message: 'Taken', errors: { email: 'Taken' } });
  });

  it('maps a Mongoose CastError to 400', async () => {
    const res = await handle(new mongoose.Error.CastError('ObjectId', 'abc', '_id'));
    assert.equal(res.statusCode, 400);
    assert.match(res.body.message, /Invalid _id/);
  });

  it('maps a duplicate key error (11000) to 409 with the field name', async () => {
    const res = await handle(Object.assign(new Error('dup'), { code: 11000, keyValue: { email: 'a@b.co' } }));
    assert.equal(res.statusCode, 409);
    assert.deepEqual(res.body.errors, { email: 'This email is already in use' });
  });

  it('maps a Mongoose VersionError to a 409 "refresh and try again"', async () => {
    const res = await handle(Object.create(mongoose.Error.VersionError.prototype));
    assert.equal(res.statusCode, 409);
  });

  it('maps a validation error to 400 with every field', async () => {
    const error = new mongoose.Error.ValidationError();
    error.addError('name', new mongoose.Error.ValidatorError({ message: 'Name is required', path: 'name' }));
    const res = await handle(error);
    assert.equal(res.statusCode, 400);
    assert.deepEqual(res.body.errors, { name: 'Name is required' });
  });

  it('maps malformed JSON to 400', async () => {
    const res = await handle(Object.assign(new Error('bad'), { type: 'entity.parse.failed' }));
    assert.equal(res.statusCode, 400);
  });

  it('hides unexpected error details behind a generic 500', async () => {
    const res = await handle(new Error('secret database detail'));
    assert.equal(res.statusCode, 500);
    assert.equal(res.body.message, 'Something went wrong on our side'); // the real cause is never the message
    assert.ok('stack' in res.body, 'development mode adds the stack for debugging');
  });
});

describe('notFound', () => {
  it('forwards a 404 ApiError naming the route', () => {
    let forwarded;
    notFound({ method: 'GET', originalUrl: '/api/x' }, null, (e) => { forwarded = e; });
    assert.equal(forwarded.statusCode, 404);
    assert.match(forwarded.message, /GET \/api\/x/);
  });
});
