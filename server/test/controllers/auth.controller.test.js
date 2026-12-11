import assert from 'node:assert/strict';
import { afterEach, describe, it, mock } from 'node:test';
import bcrypt from 'bcryptjs';
import { changePassword, getMe, login, logout, registerCustomer, registerSeller, registerTrainer, updateMe } from '../../src/controllers/auth.controller.js';
import { Gym } from '../../src/models/Gym.js';
import { Seller } from '../../src/models/Seller.js';
import { Trainer } from '../../src/models/Trainer.js';
import { User } from '../../src/models/User.js';

const fakeRes = () => {
  const res = { statusCode: 200, body: null, cookies: [], cleared: 0 };
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (body) => { res.body = body; return res; };
  res.cookie = (...args) => res.cookies.push(args);
  res.clearCookie = () => { res.cleared += 1; };
  return res;
};

afterEach(() => mock.restoreAll());

const account = { name: 'Ali', email: 'ali@example.com', password: 'secret1', phone: '03001234567' };

describe('registration', () => {
  it('creates a customer, sets the login cookie and answers 201', async () => {
    mock.method(User, 'exists', async () => null);
    const created = [];
    mock.method(User, 'create', async (data) => { created.push(data); return { _id: 'u1', ...data }; });
    const res = fakeRes();
    await registerCustomer({ body: account }, res);
    assert.equal(res.statusCode, 201);
    assert.equal(created[0].role, 'customer');
    assert.equal(res.cookies.length, 1);
  });

  it('only copies the whitelisted account fields (no role injection)', async () => {
    mock.method(User, 'exists', async () => null);
    const created = [];
    mock.method(User, 'create', async (data) => { created.push(data); return { _id: 'u1', ...data }; });
    await registerCustomer({ body: { ...account, role: 'admin', isActive: false } }, fakeRes());
    assert.equal(created[0].role, 'customer');
    assert.equal(created[0].isActive, undefined);
  });

  it('rejects an email that is already registered with 409', async () => {
    mock.method(User, 'exists', async () => ({ _id: 'x' }));
    await assert.rejects(registerCustomer({ body: account }, fakeRes()), (e) => e.statusCode === 409 && Boolean(e.errors.email));
  });

  it('creates a trainer profile together with the account', async () => {
    mock.method(User, 'exists', async () => null);
    mock.method(User, 'create', async (data) => ({ _id: 'u1', ...data }));
    mock.method(Gym, 'exists', async () => ({ _id: 'g1' }));
    const profiles = [];
    mock.method(Trainer, 'create', async (data) => { profiles.push(data); return data; });
    const res = fakeRes();
    await registerTrainer({ body: { ...account, specialization: 'Yoga', experienceYears: 3, hourlyRate: 1500, availability: 'both', bio: 'b', gym: 'g1' }, file: { filename: 't.jpg' } }, res);
    assert.equal(profiles[0].gym, 'g1');
    assert.equal(profiles[0].image, '/uploads/images/t.jpg');
  });

  it('rejects a trainer who picks a gym that does not exist', async () => {
    mock.method(Gym, 'exists', async () => null);
    await assert.rejects(registerTrainer({ body: { ...account, gym: 'bad' } }, fakeRes()), (e) => e.statusCode === 400);
  });

  it('rolls the account back when the profile cannot be created', async () => {
    mock.method(User, 'exists', async () => null);
    mock.method(User, 'create', async (data) => ({ _id: 'u1', ...data }));
    const deleted = [];
    mock.method(User, 'deleteOne', async (filter) => { deleted.push(filter); });
    mock.method(Seller, 'create', async () => { throw new Error('profile failed'); });
    await assert.rejects(registerSeller({ body: { ...account, businessName: 'Shop', businessAddress: 'x', businessPhone: '0300' } }, fakeRes()), /profile failed/);
    assert.deepEqual(deleted, [{ _id: 'u1' }]);
  });
});

describe('login / logout / me', () => {
  const withPassword = async (extra = {}) => {
    const hash = await bcrypt.hash('secret1', 4);
    return { _id: 'u1', role: 'customer', isActive: true, comparePassword: (p) => bcrypt.compare(p, hash), ...extra };
  };
  const stubUser = (user) => mock.method(User, 'findOne', () => ({ select: async () => user }));
  const run = (body) => { const res = fakeRes(); return login({ body }, res).then(() => res); };

  it('logs in with the right password and sets a cookie', async () => {
    stubUser(await withPassword());
    const res = await run({ email: 'ali@example.com', password: 'secret1' });
    assert.equal(res.cookies.length, 1);
    assert.equal(res.body.profile, null);
  });

  it('uses the same message for an unknown email and a wrong password', async () => {
    stubUser(null);
    const unknown = await run({ email: 'x@y.co', password: 'secret1' }).catch((e) => e);
    stubUser(await withPassword());
    const wrong = await run({ email: 'ali@example.com', password: 'nope' }).catch((e) => e);
    assert.equal(unknown.statusCode, 401);
    assert.equal(wrong.message, unknown.message);
  });

  it('refuses deactivated accounts with 403', async () => {
    stubUser(await withPassword({ isActive: false }));
    await assert.rejects(run({ email: 'a@b.co', password: 'secret1' }), (e) => e.statusCode === 403);
  });

  it('returns the trainer profile for trainers', async () => {
    stubUser(await withPassword({ role: 'trainer' }));
    mock.method(Trainer, 'findOne', () => ({ populate: async () => ({ _id: 't1' }) }));
    assert.deepEqual((await run({ email: 'a@b.co', password: 'secret1' })).body.profile, { _id: 't1' });
  });

  it('logout clears the cookie', () => {
    const res = fakeRes();
    logout({}, res);
    assert.equal(res.cleared, 1);
  });

  it('getMe returns the user and the seller profile', async () => {
    mock.method(Seller, 'findOne', async () => ({ _id: 's1' }));
    const res = fakeRes();
    await getMe({ user: { _id: 'u1', role: 'seller' } }, res);
    assert.deepEqual(res.body.profile, { _id: 's1' });
  });
});

describe('updateMe / changePassword', () => {
  it('lets a user keep their own email without a uniqueness check', async () => {
    let checked = false;
    mock.method(User, 'exists', async () => { checked = true; return null; });
    const user = { email: 'a@b.co', save: async () => {} };
    await updateMe({ user, body: { email: 'a@b.co', name: 'New' } }, fakeRes());
    assert.equal(checked, false);
    assert.equal(user.name, 'New');
  });

  it('refuses a new email that belongs to someone else', async () => {
    mock.method(User, 'exists', async () => ({ _id: 'other' }));
    await assert.rejects(updateMe({ user: { email: 'a@b.co' }, body: { email: 'c@d.co' } }, fakeRes()), (e) => e.statusCode === 409);
  });

  const stubPasswordUser = (correct) => {
    const user = { password: 'old', comparePassword: async () => correct, save: async () => {}, _id: 'u1' };
    mock.method(User, 'findById', () => ({ select: async () => user }));
    return user;
  };

  it('changes the password, stamps passwordChangedAt and keeps this device logged in', async () => {
    const user = stubPasswordUser(true);
    const res = fakeRes();
    await changePassword({ user: { _id: 'u1' }, body: { currentPassword: 'old', newPassword: 'brandnew' } }, res);
    assert.equal(user.password, 'brandnew');
    assert.ok(user.passwordChangedAt instanceof Date);
    assert.equal(res.cookies.length, 1);
  });

  it('refuses when the current password is wrong', async () => {
    stubPasswordUser(false);
    await assert.rejects(changePassword({ user: { _id: 'u1' }, body: { currentPassword: 'x', newPassword: 'brandnew' } }, fakeRes()), (e) => e.statusCode === 400);
  });
});
