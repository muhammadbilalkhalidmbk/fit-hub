/**
 * Resets FitHub's collections and fills them with demo data.
 * Run with: npm run seed  (only FitHub's own collections are cleared).
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { AIConversation } from '../models/AIConversation.js';
import { AIUsageLog } from '../models/AIUsageLog.js';
import { BodyProgress } from '../models/BodyProgress.js';
import { Booking } from '../models/Booking.js';
import { Coupon } from '../models/Coupon.js';
import { DailyCheckin } from '../models/DailyCheckin.js';
import { DietPlan } from '../models/DietPlan.js';
import { FitnessProfile } from '../models/FitnessProfile.js';
import { FoodLog } from '../models/FoodLog.js';
import { Gym } from '../models/Gym.js';
import { Order } from '../models/Order.js';
import { Plan } from '../models/Plan.js';
import { Product } from '../models/Product.js';
import { Review } from '../models/Review.js';
import { Seller } from '../models/Seller.js';
import { Subscription } from '../models/Subscription.js';
import { Trainer } from '../models/Trainer.js';
import { User } from '../models/User.js';
import { WorkoutPlan } from '../models/WorkoutPlan.js';
import { IMAGES_DIR, PROGRESS_DIR, RECEIPTS_DIR, ensureUploadDirs, imageUrl } from '../utils/files.js';
import * as data from './data.js';

const ASSETS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'assets');
const DAY = 24 * 60 * 60 * 1000;
const daysFromNow = (days, hour = 18) => {
  const date = new Date(Date.now() + days * DAY);
  date.setHours(hour, 0, 0, 0);
  return date;
};

const PASSWORDS = { admin: 'admin123', trainer: 'trainer123', seller: 'seller123', customer: 'customer123' };

async function resetDatabase() {
  const models = [
    User, Gym, Trainer, Seller, Product, Plan, Subscription, Order, Booking, Review, Coupon,
    // AI Fitness Coach
    FitnessProfile, DietPlan, WorkoutPlan, FoodLog, BodyProgress, AIConversation, DailyCheckin, AIUsageLog,
  ];
  await Promise.all(models.map((model) => model.deleteMany({})));
  await Promise.all(models.map((model) => model.syncIndexes()));

  await fs.rm(IMAGES_DIR, { recursive: true, force: true });
  await fs.rm(RECEIPTS_DIR, { recursive: true, force: true });
  await fs.rm(PROGRESS_DIR, { recursive: true, force: true });
  await ensureUploadDirs();
}

/** Copies a seed asset into uploads and returns its public URL. */
async function seedImage(filename) {
  if (!filename) return '';
  await fs.copyFile(path.join(ASSETS_DIR, filename), path.join(IMAGES_DIR, filename));
  return imageUrl(filename);
}

async function seedReceipt() {
  const filename = 'demo-receipt.svg';
  await fs.copyFile(path.join(ASSETS_DIR, filename), path.join(RECEIPTS_DIR, filename));
  return filename;
}

async function createUser({ name, email, phone }, role) {
  return User.create({ name, email, phone, role, password: PASSWORDS[role] });
}

async function seed() {
  // Seeding deletes everything and creates accounts with public demo passwords.
  if (env.isProduction && !process.argv.includes('--force')) {
    throw new Error('Refusing to seed a production database. Add --force only if you really mean it.');
  }
  await connectDB();
  await resetDatabase();

  await createUser({ name: 'System Administrator', email: 'admin@fithub.com', phone: '+92 300 0000000' }, 'admin');

  // Gyms
  const gyms = {};
  for (const { key, image, ...gym } of data.gyms) {
    gyms[key] = await Gym.create({ ...gym, image: await seedImage(image) });
  }

  // Trainers
  const trainers = {};
  for (const { key, name, email, phone, gym, pending, image, ...profile } of data.trainers) {
    const user = await createUser({ name, email, phone }, 'trainer');
    trainers[key] = await Trainer.create({ ...profile, user: user._id, gym: gyms[gym]._id, isApproved: !pending, image: await seedImage(image) });
  }

  // Sellers & products
  const sellers = {};
  for (const { key, name, email, phone, pending, ...business } of data.sellers) {
    const user = await createUser({ name, email, phone }, 'seller');
    sellers[key] = await Seller.create({ ...business, user: user._id, isApproved: !pending });
  }
  const products = {};
  for (const { key, seller, image, ...product } of data.products) {
    products[key] = await Product.create({ ...product, seller: sellers[seller]._id, image: await seedImage(image) });
  }

  // Plans & coupons
  const plans = {};
  for (const { key, ...plan } of data.plans) plans[key] = await Plan.create(plan);
  for (const { validForDays, ...coupon } of data.coupons) {
    await Coupon.create({ ...coupon, validUntil: daysFromNow(validForDays, 23) });
  }

  // Customers
  const customers = {};
  for (const { key, ...customer } of data.customers) customers[key] = await createUser(customer, 'customer');
  const { ayesha, bilal } = customers;
  const receipt = await seedReceipt();

  const snapshot = (plan) => ({ name: plan.name, price: plan.price, durationMonths: plan.durationMonths });

  // Ayesha: active 6-month membership. Bilal: expired monthly + a renewal awaiting review.
  await Subscription.create([
    {
      user: ayesha._id, plan: plans.halfyear._id, planSnapshot: snapshot(plans.halfyear), status: 'active',
      paymentMethod: 'jazzcash', transactionId: 'JC-48213377', receipt,
      startDate: daysFromNow(-40), endDate: daysFromNow(140), reviewedAt: daysFromNow(-40),
    },
    {
      user: bilal._id, plan: plans.monthly._id, planSnapshot: snapshot(plans.monthly), status: 'active',
      paymentMethod: 'easypaisa', transactionId: 'EP-99120456', receipt,
      startDate: daysFromNow(-70), endDate: daysFromNow(-40), reviewedAt: daysFromNow(-70),
    },
    {
      user: bilal._id, plan: plans.yearly._id, planSnapshot: snapshot(plans.yearly), status: 'pending',
      paymentMethod: 'bank', transactionId: 'HBL-30017788', receipt,
    },
  ]);

  // AI Coach: a ready-made fitness profile so the demo member can use every AI feature immediately.
  await FitnessProfile.create({
    user: ayesha._id, sex: 'female', age: 27, heightCm: 163, weightKg: 66, targetWeightKg: 60, goal: 'lose_weight',
    activityLevel: 'moderate', experience: 'beginner', workoutDaysPerWeek: 4, equipment: 'full_gym',
    dietaryPreferences: ['halal', 'high protein'], allergies: ['peanuts'], healthLimitations: 'Mild lower back pain',
  });

  // Orders
  const line = (product, quantity, status) => ({
    product: products[product]._id,
    seller: products[product].seller,
    name: products[product].name,
    image: products[product].image,
    price: products[product].price,
    quantity,
    status,
  });
  const ayeshaAddress = { fullName: ayesha.name, phone: ayesha.phone, address: 'House 12, Street 4, Gulberg III', city: 'Lahore' };

  await Order.create([
    {
      user: ayesha._id, items: [line('whey', 1, 'delivered'), line('shaker', 2, 'delivered')],
      subtotal: 10300, total: 10300, shippingAddress: ayeshaAddress, createdAt: daysFromNow(-25, 12),
    },
    {
      user: ayesha._id, items: [line('dumbbells', 1, 'shipped'), line('creatine', 1, 'pending')],
      subtotal: 18800, discount: 1000, total: 17800, couponCode: 'SAVE20', shippingAddress: ayeshaAddress,
      createdAt: daysFromNow(-2, 15),
    },
    {
      user: bilal._id, items: [line('yogamat', 1, 'pending'), line('bands', 1, 'pending')],
      subtotal: 6300, total: 6300, createdAt: daysFromNow(-1, 10),
      shippingAddress: { fullName: bilal.name, phone: bilal.phone, address: 'Flat 7, Block B, Clifton', city: 'Karachi' },
    },
  ]);

  // Bookings & reviews
  const booking = (customer, trainer, daysAhead, hours, mode, status, extra = {}) => {
    const start = daysFromNow(daysAhead);
    return Booking.create({
      customer: customer._id, trainer: trainers[trainer]._id, sessionDate: start,
      sessionEnd: new Date(start.getTime() + hours * 60 * 60 * 1000), durationHours: hours, mode,
      hourlyRate: trainers[trainer].hourlyRate, totalCost: trainers[trainer].hourlyRate * hours, status, ...extra,
    });
  };
  const review = async (bookingDoc, rating, comment) => {
    await Review.create({ trainer: bookingDoc.trainer, customer: bookingDoc.customer, booking: bookingDoc._id, rating, comment });
    bookingDoc.isReviewed = true;
    await bookingDoc.save();
  };

  await review(await booking(ayesha, 'ahmad', -10, 1, 'in-person', 'completed'), 5, 'Ahmad fixed my squat form in one session. Super motivating and very knowledgeable!');
  await booking(ayesha, 'sara', -5, 1, 'online', 'completed', { notes: 'Focus on lower-back mobility please' });
  await booking(ayesha, 'hassan', 3, 1, 'in-person', 'confirmed', { notes: 'First CrossFit session' });
  await booking(ayesha, 'fatima', 5, 2, 'online', 'pending');

  await review(await booking(bilal, 'ahmad', -60, 2, 'in-person', 'completed'), 4, 'Solid program and great attention to detail.');
  await review(await booking(bilal, 'sara', -55, 1, 'online', 'completed'), 5, 'Relaxing yet challenging. My flexibility has improved a lot.');
  await review(await booking(bilal, 'ali', -50, 1, 'in-person', 'completed'), 5, 'Learned practical self-defence moves and got a great workout.');
  await review(await booking(bilal, 'hassan', -45, 1, 'in-person', 'completed'), 4, 'Intense sessions — exactly what I wanted.');
  await review(await booking(bilal, 'fatima', -42, 1, 'online', 'completed'), 5, 'Very supportive coach with practical diet tips.');

  console.log('\nSeed complete. Demo accounts:');
  console.table([
    { role: 'admin', email: 'admin@fithub.com', password: PASSWORDS.admin },
    { role: 'customer', email: 'customer@fithub.com', password: PASSWORDS.customer },
    { role: 'trainer', email: 'ahmad@fithub.com', password: PASSWORDS.trainer },
    { role: 'seller', email: 'seller@fitstore.com', password: PASSWORDS.seller },
  ]);
}

seed()
  .catch((err) => {
    console.error('Seeding failed:', err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
