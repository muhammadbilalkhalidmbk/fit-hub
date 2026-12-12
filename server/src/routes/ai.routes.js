import { Router } from 'express';
import * as checkins from '../controllers/ai/checkins.controller.js';
import * as coach from '../controllers/ai/coach.controller.js';
import * as nutrition from '../controllers/ai/nutrition.controller.js';
import * as plans from '../controllers/ai/plans.controller.js';
import * as progress from '../controllers/ai/progress.controller.js';
import { aiRateLimit, attachAITier, enforceDailyQuota, lookupRateLimit, requireMember } from '../middleware/aiAccess.js';
import { foodImageUpload, progressPhotoUpload } from '../middleware/aiUpload.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  calculatorSchema,
  chatSchema,
  checkinSchema,
  completeExerciseSchema,
  dateQuery,
  fitnessProfileSchema,
  foodLogSchema,
  foodSearchQuery,
  planRequestSchema,
  planUpdateSchema,
  progressSchema,
  waterSchema,
  weekQuery,
} from '../validators/ai.validator.js';

/**
 * AI Fitness Coach API (/api/ai).
 * Access level is decided on the server for every request (attachAITier):
 * guests -> calculator, logged-in non-members -> basic chat, members -> everything.
 */
const router = Router();
router.use(attachAITier);

const member = [requireAuth, requireMember];
const usesAI = [aiRateLimit, enforceDailyQuota]; // endpoints that call an AI provider
/** Saving progress only counts against the AI limit when a photo is to be analysed. */
const onlyWhenAnalyzing = (middleware) => (req, res, next) =>
  req.file && req.body.analyze ? middleware(req, res, next) : next();

/* Phase 1 — basic AI, profile, chat */
router.get('/status', coach.getStatus);
router.post('/calculate', validate(calculatorSchema), coach.calculate);
router.post('/chat', requireAuth, ...usesAI, validate(chatSchema), coach.chat);

router.get('/profile', requireRole('customer'), coach.getProfile);
router.put('/profile', requireRole('customer'), validate(fitnessProfileSchema), coach.saveProfile);

router.get('/conversations', ...member, coach.listConversations);
router.get('/conversations/:id', ...member, coach.getConversation);
router.delete('/conversations/:id', ...member, coach.deleteConversation);

/* Phase 2 — diet & workout planners */
router.get('/diet-plans', ...member, plans.listDietPlans);
router.post('/diet-plans/generate', ...member, ...usesAI, validate(planRequestSchema), plans.generateDietPlan);
router.get('/diet-plans/:id', ...member, plans.getDietPlan);
router.patch('/diet-plans/:id', ...member, validate(planUpdateSchema), plans.updateDietPlan);
router.delete('/diet-plans/:id', ...member, plans.deleteDietPlan);

router.get('/workout-plans', ...member, plans.listWorkoutPlans);
router.post('/workout-plans/generate', ...member, ...usesAI, validate(planRequestSchema), plans.generateWorkoutPlan);
router.get('/workout-plans/:id', ...member, plans.getWorkoutPlan);
router.patch('/workout-plans/:id', ...member, validate(planUpdateSchema), plans.updateWorkoutPlan);
router.delete('/workout-plans/:id', ...member, plans.deleteWorkoutPlan);
router.post('/workout-plans/:id/complete', ...member, validate(completeExerciseSchema), plans.toggleExercise);
router.get('/workout-history', ...member, plans.getWorkoutHistory);

/* Phase 3 — food scanner & calorie tracker */
router.post('/food/scan', ...member, ...usesAI, ...foodImageUpload, nutrition.scanFood);
router.get('/food/search', ...member, lookupRateLimit, validate(foodSearchQuery, 'query'), nutrition.searchFood);
router.get('/food/barcode/:code', ...member, lookupRateLimit, nutrition.barcodeLookup);
router.post('/food/logs', ...member, validate(foodLogSchema), nutrition.addFoodLogs);
router.delete('/food/logs/:id', ...member, nutrition.deleteFoodLog);
router.get('/tracker', ...member, validate(dateQuery, 'query'), nutrition.getTracker);
router.post('/water', ...member, validate(waterSchema), nutrition.addWater);

/* Phase 4 — body progress */
router.get('/progress', ...member, progress.listProgress);
router.post(
  '/progress',
  ...member,
  ...progressPhotoUpload,
  validate(progressSchema),
  ...usesAI.map(onlyWhenAnalyzing),
  progress.createProgress,
);
router.post('/progress/:id/analyze', ...member, ...usesAI, progress.analyzeProgress);
router.get('/progress/:id/photo', ...member, progress.getProgressPhoto);
router.delete('/progress/:id', ...member, progress.deleteProgress);

/* Phase 5 — daily follow-ups & weekly reports */
router.get('/checkins/today', ...member, checkins.getTodayCheckin);
router.get('/checkins', ...member, checkins.listCheckins);
router.post('/checkins/today', ...member, ...usesAI, validate(checkinSchema), checkins.submitCheckin);
router.get('/reports/weekly', ...member, validate(weekQuery, 'query'), checkins.getWeeklyReport);
router.post('/reports/weekly/insights', ...member, ...usesAI, validate(weekQuery, 'query'), checkins.getWeeklyInsights);

/* Monitoring */
router.get('/admin/health', requireRole('admin'), coach.getAIHealth);

export default router;
