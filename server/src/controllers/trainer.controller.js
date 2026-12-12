import { isAdmin } from '../middleware/auth.js';
import { Booking } from '../models/Booking.js';
import { Gym } from '../models/Gym.js';
import { Review } from '../models/Review.js';
import { Trainer } from '../models/Trainer.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { imageUrl, removeImage } from '../utils/files.js';
import { containsRegex } from '../utils/query.js';
import { inactiveUserIds } from '../utils/visibility.js';

const SORTS = {
  rating: { 'rating.average': -1, 'rating.count': -1 },
  'price-asc': { hourlyRate: 1 },
  'price-desc': { hourlyRate: -1 },
  experience: { experienceYears: -1 },
};

/** GET /api/trainers?search=&gym=&availability=&sort=&status=&scope=all */
export async function listTrainers(req, res) {
  const { search, gym, availability, sort = 'rating', status, scope } = req.validatedQuery;
  const adminView = isAdmin(req) && scope === 'all';
  const filter = {};

  if (adminView) {
    if (status) filter.isApproved = status === 'approved';
  } else {
    filter.isApproved = true;
    filter.user = { $nin: await inactiveUserIds('trainer') };
  }

  if (gym) filter.gym = gym;
  // "online" trainers include those who offer both modes, same for "in-person".
  if (availability) filter.availability = availability === 'both' ? 'both' : { $in: [availability, 'both'] };
  if (search) {
    const regex = containsRegex(search);
    const matchingUsers = await User.find({ role: 'trainer', name: regex }).distinct('_id');
    filter.$or = [{ specialization: regex }, { user: { $in: matchingUsers } }];
  }

  const userFields = adminView ? 'name email phone isActive createdAt' : 'name';
  const trainers = await Trainer.find(filter)
    .populate('user', userFields)
    .populate('gym', 'name city')
    .sort(SORTS[sort]);

  res.json({ trainers });
}

/** GET /api/trainers/:id — public profile with recent reviews. */
export async function getTrainer(req, res) {
  const trainer = await Trainer.findById(req.params.id).populate('user', 'name isActive').populate('gym', 'name city address');
  const isOwner = Boolean(req.user && trainer?.user) && String(trainer.user._id) === String(req.user._id);
  const isPublic = trainer?.isApproved && trainer.user?.isActive;
  if (!trainer?.user || (!isPublic && !isAdmin(req) && !isOwner)) {
    throw ApiError.notFound('Trainer not found');
  }

  const reviews = await Review.find({ trainer: trainer._id })
    .populate('customer', 'name')
    .sort({ createdAt: -1 })
    .limit(20);

  res.json({ trainer, reviews });
}

/** PATCH /api/trainers/me — the logged-in trainer edits their own profile. */
export async function updateMyProfile(req, res) {
  const trainer = await Trainer.findOne({ user: req.user._id });
  if (!trainer) throw ApiError.notFound('Trainer profile not found');

  if (req.body.gym && !(await Gym.exists({ _id: req.body.gym, isActive: true }))) {
    throw ApiError.badRequest('Please choose a valid gym', { gym: 'Selected gym does not exist' });
  }

  Object.assign(trainer, req.body);
  const oldImage = trainer.image;
  if (req.file) trainer.image = imageUrl(req.file.filename);
  await trainer.save();
  if (req.file) await removeImage(oldImage);
  await trainer.populate('gym', 'name city');
  res.json({ profile: trainer });
}

/** PATCH /api/trainers/:id/approval (admin) */
export async function setTrainerApproval(req, res) {
  const trainer = await Trainer.findByIdAndUpdate(
    req.params.id,
    { isApproved: req.body.isApproved },
    { returnDocument: 'after' },
  ).populate('user', 'name email phone isActive createdAt').populate('gym', 'name city');
  if (!trainer) throw ApiError.notFound('Trainer not found');
  res.json({ trainer });
}

/**
 * DELETE /api/trainers/:id (admin). Trainers with booking history can't be
 * deleted (it would break customers' records) — suspend them instead.
 */
export async function deleteTrainer(req, res) {
  const trainer = await Trainer.findById(req.params.id);
  if (!trainer) throw ApiError.notFound('Trainer not found');

  if (await Booking.exists({ trainer: trainer._id })) {
    throw ApiError.conflict('This trainer has booking history. Revoke their approval instead of deleting.');
  }

  await removeImage(trainer.image);
  await Review.deleteMany({ trainer: trainer._id });
  await User.deleteOne({ _id: trainer.user });
  await trainer.deleteOne();
  res.json({ message: 'Trainer deleted' });
}
