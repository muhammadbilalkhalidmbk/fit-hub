import { z } from 'zod';
import { MEAL_TYPES } from '../models/FoodLog.js';
import { ACTIVITY_LEVELS, EQUIPMENT, EXPERIENCE_LEVELS, GOALS } from '../models/FitnessProfile.js';
import { boolish, number, objectId, optionalNumber, optionalText, stringList, text } from './common.js';

const dayKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the YYYY-MM-DD date format');

const bodyBasics = {
  sex: z.enum(['male', 'female'], { error: 'Choose male or female' }),
  age: number('Age', { min: 13, max: 100, int: true }),
  heightCm: number('Height', { min: 100, max: 250 }),
  weightKg: number('Weight', { min: 30, max: 300 }),
  activityLevel: z.enum(ACTIVITY_LEVELS).optional(),
  goal: z.enum(GOALS).optional(),
};

/** Free calculator (no login, no AI). */
export const calculatorSchema = z.object(bodyBasics);

export const fitnessProfileSchema = z.object({
  ...bodyBasics,
  goal: z.enum(GOALS, { error: 'Choose a goal' }),
  targetWeightKg: optionalNumber('Target weight', { min: 30, max: 300 }),
  experience: z.enum(EXPERIENCE_LEVELS).optional(),
  workoutDaysPerWeek: number('Workout days', { min: 1, max: 7, int: true }).optional(),
  equipment: z.enum(EQUIPMENT).optional(),
  dietaryPreferences: stringList.optional(),
  allergies: stringList.optional(),
  healthLimitations: optionalText(500),
});

export const chatSchema = z.object({
  message: text('Message', { max: 2000 }),
  conversationId: objectId.optional(),
});

export const planRequestSchema = z.object({
  notes: optionalText(300), // extra wishes, e.g. "no fish", "short sessions"
});

export const planUpdateSchema = z.object({
  title: text('Title', { max: 100 }).optional(),
  isActive: boolish.optional(),
});

export const completeExerciseSchema = z.object({
  exerciseId: objectId,
  date: dayKey.optional(),
});

const foodEntry = z.object({
  name: text('Food name', { max: 120 }),
  grams: number('Quantity', { min: 1, max: 5000 }),
  mealType: z.enum(MEAL_TYPES, { error: 'Choose a meal' }),
  per100g: z.object({
    calories: number('Calories', { min: 0, max: 900 }),
    protein: number('Protein', { min: 0, max: 100 }),
    carbs: number('Carbs', { min: 0, max: 100 }),
    fat: number('Fat', { min: 0, max: 100 }),
  }),
  source: z.enum(['manual', 'scan', 'usda', 'barcode']).optional(),
});

export const foodLogSchema = z.object({
  date: dayKey.optional(),
  entries: z.array(foodEntry).min(1, 'Add at least one food').max(20),
});

export const waterSchema = z.object({
  amountMl: number('Amount', { min: -2000, max: 3000, int: true }),
});

export const progressSchema = z.object({
  date: dayKey.optional(),
  weightKg: optionalNumber('Weight', { min: 30, max: 300 }),
  waistCm: optionalNumber('Waist', { min: 30, max: 250 }),
  chestCm: optionalNumber('Chest', { min: 30, max: 250 }),
  hipsCm: optionalNumber('Hips', { min: 30, max: 250 }),
  armCm: optionalNumber('Arm', { min: 10, max: 100 }),
  thighCm: optionalNumber('Thigh', { min: 20, max: 150 }),
  notes: optionalText(500),
  analyze: boolish.optional(),
});

export const checkinSchema = z.object({
  workoutDone: boolish,
  dietFollowed: z.enum(['yes', 'partly', 'no'], { error: 'Choose an option' }),
  sleepHours: number('Sleep', { min: 0, max: 24 }),
  energyLevel: number('Energy', { min: 1, max: 5, int: true }),
  waterMl: optionalNumber('Water', { min: 0, max: 15000 }),
  notes: optionalText(500),
});

export const weekQuery = z.object({ start: dayKey.optional() });
export const dateQuery = z.object({ date: dayKey.optional() });
export const foodSearchQuery = z.object({ q: text('Search', { min: 3, max: 80 }) });
