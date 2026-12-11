import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import bcrypt from 'bcryptjs';
import { User } from '../../src/models/User.js';

describe('User model', () => {
  const make = (extra = {}) => new User({ name: 'Ali', email: 'ALI@Example.com', password: 'secret1', ...extra });

  it('lower-cases the email and defaults to an active customer', () => {
    const user = make();
    assert.equal(user.email, 'ali@example.com');
    assert.equal(user.role, 'customer');
    assert.equal(user.isActive, true);
  });

  it('rejects an unknown role and a short password', () => {
    assert.ok(make({ role: 'superuser' }).validateSync().errors.role);
    assert.ok(make({ password: '123' }).validateSync().errors.password);
  });

  it('never serialises the password hash or the password-change stamp', () => {
    const json = make({ passwordChangedAt: new Date() }).toJSON();
    assert.equal(json.password, undefined);
    assert.equal(json.passwordChangedAt, undefined);
    assert.equal(json.__v, undefined);
    assert.equal(json.email, 'ali@example.com');
  });

  it('compares a candidate with the stored bcrypt hash', async () => {
    const user = make({ password: await bcrypt.hash('secret1', 4) });
    assert.equal(await user.comparePassword('secret1'), true);
    assert.equal(await user.comparePassword('Secret1'), false);
  });
});
