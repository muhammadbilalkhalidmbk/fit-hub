import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { AUTH_COOKIE, clearAuthCookie, setAuthCookie, signToken, verifyToken } from '../../src/utils/token.js';

describe('auth tokens', () => {
  it('signs a token that verifies back to the same user id', () => {
    const payload = verifyToken(signToken('user-1'));
    assert.equal(payload.id, 'user-1');
    assert.ok(payload.exp > payload.iat);
  });

  it('rejects a tampered token', () => {
    const token = signToken('user-1');
    assert.throws(() => verifyToken(`${token}x`));
  });

  it('rejects garbage', () => {
    assert.throws(() => verifyToken('not-a-token'));
  });

  it('stores the token in an httpOnly cookie', () => {
    const calls = [];
    setAuthCookie({ cookie: (...args) => calls.push(args) }, 'user-1');
    const [name, value, options] = calls[0];
    assert.equal(name, AUTH_COOKIE);
    assert.equal(verifyToken(value).id, 'user-1');
    assert.equal(options.httpOnly, true);
    assert.equal(options.sameSite, 'lax');
  });

  it('clears the cookie on logout', () => {
    const calls = [];
    clearAuthCookie({ clearCookie: (...args) => calls.push(args) });
    assert.equal(calls[0][0], AUTH_COOKIE);
    assert.equal(calls[0][1].maxAge, undefined);
  });
});
