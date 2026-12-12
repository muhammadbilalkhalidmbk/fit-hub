import { Gym } from '../models/Gym.js';
import { Seller } from '../models/Seller.js';
import { Trainer } from '../models/Trainer.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { imageUrl } from '../utils/files.js';
import { clearAuthCookie, setAuthCookie } from '../utils/token.js';

/** Returns the role-specific profile (trainer or seller) for a user, if any. */
export async function getProfileFor(user) {
  if (user.role === 'trainer') return Trainer.findOne({ user: user._id }).populate('gym', 'name city');
  if (user.role === 'seller') return Seller.findOne({ user: user._id });
  return null;
}

async function assertEmailAvailable(email) {
  if (await User.exists({ email })) {
    throw ApiError.conflict('An account with this email already exists', { email: 'This email is already registered' });
  }
}

/** Creates the user, then runs `createProfile`; rolls the user back if that fails. */
async function createAccount(res, accountData, role, createProfile) {
  await assertEmailAvailable(accountData.email);
  const user = await User.create({ ...accountData, role });

  let profile = null;
  try {
    profile = createProfile ? await createProfile(user) : null;
  } catch (err) {
    await User.deleteOne({ _id: user._id });
    throw err;
  }

  setAuthCookie(res, user._id);
  res.status(201).json({ user, profile });
}

const pickAccount = ({ name, email, password, phone }) => ({ name, email, password, phone });

export async function registerCustomer(req, res) {
  await createAccount(res, pickAccount(req.body), 'customer');
}

export async function registerTrainer(req, res) {
  const { specialization, experienceYears, hourlyRate, availability, bio, gym } = req.body;
  if (gym && !(await Gym.exists({ _id: gym, isActive: true }))) {
    throw ApiError.badRequest('Please choose a valid gym', { gym: 'Selected gym does not exist' });
  }

  await createAccount(res, pickAccount(req.body), 'trainer', (user) =>
    Trainer.create({
      user: user._id,
      gym: gym || null,
      specialization,
      experienceYears,
      hourlyRate,
      availability,
      bio,
      image: req.file ? imageUrl(req.file.filename) : '',
    }),
  );
}

export async function registerSeller(req, res) {
  const { businessName, businessAddress, businessPhone } = req.body;
  await createAccount(res, pickAccount(req.body), 'seller', (user) =>
    Seller.create({ user: user._id, businessName, businessAddress, businessPhone }),
  );
}

export async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    throw ApiError.unauthorized('Invalid email or password');
  }
  if (!user.isActive) {
    throw ApiError.forbidden('Your account has been deactivated. Please contact support.');
  }

  setAuthCookie(res, user._id);
  res.json({ user, profile: await getProfileFor(user) });
}

export function logout(_req, res) {
  clearAuthCookie(res);
  res.json({ message: 'Logged out' });
}

export async function getMe(req, res) {
  res.json({ user: req.user, profile: await getProfileFor(req.user) });
}

export async function updateMe(req, res) {
  if (req.body.email && req.body.email !== req.user.email) {
    await assertEmailAvailable(req.body.email);
  }
  Object.assign(req.user, req.body);
  await req.user.save();
  res.json({ user: req.user });
}

export async function changePassword(req, res) {
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(req.body.currentPassword))) {
    throw ApiError.badRequest('Current password is incorrect', { currentPassword: 'Incorrect password' });
  }
  user.password = req.body.newPassword;
  user.passwordChangedAt = new Date();
  await user.save();
  setAuthCookie(res, user._id); // keep this device logged in
  res.json({ message: 'Password updated' });
}
