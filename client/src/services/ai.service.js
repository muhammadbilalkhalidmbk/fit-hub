import { api, toFormData } from '../lib/api';

/** AI Fitness Coach API. Access level is always decided by the server. */
export const aiService = {
  status: () => api.get('/ai/status').then((r) => r.data),
  calculate: (values) => api.post('/ai/calculate', values).then((r) => r.data.result),

  chat: (message, conversationId) => api.post('/ai/chat', { message, conversationId }).then((r) => r.data),
  conversations: () => api.get('/ai/conversations').then((r) => r.data.conversations),
  conversation: (id) => api.get(`/ai/conversations/${id}`).then((r) => r.data.conversation),
  deleteConversation: (id) => api.delete(`/ai/conversations/${id}`).then((r) => r.data),

  profile: () => api.get('/ai/profile').then((r) => r.data),
  saveProfile: (values) => api.put('/ai/profile', values).then((r) => r.data),

  dietPlans: () => api.get('/ai/diet-plans').then((r) => r.data.plans),
  dietPlan: (id = 'active') => api.get(`/ai/diet-plans/${id}`).then((r) => r.data.plan),
  generateDietPlan: (notes) => api.post('/ai/diet-plans/generate', { notes }).then((r) => r.data.plan),
  updateDietPlan: (id, values) => api.patch(`/ai/diet-plans/${id}`, values).then((r) => r.data.plan),
  deleteDietPlan: (id) => api.delete(`/ai/diet-plans/${id}`).then((r) => r.data),

  workoutPlans: () => api.get('/ai/workout-plans').then((r) => r.data.plans),
  workoutPlan: (id = 'active') => api.get(`/ai/workout-plans/${id}`).then((r) => r.data.plan),
  generateWorkoutPlan: (notes) => api.post('/ai/workout-plans/generate', { notes }).then((r) => r.data.plan),
  updateWorkoutPlan: (id, values) => api.patch(`/ai/workout-plans/${id}`, values).then((r) => r.data.plan),
  deleteWorkoutPlan: (id) => api.delete(`/ai/workout-plans/${id}`).then((r) => r.data),
  toggleExercise: (planId, exerciseId, date) => api.post(`/ai/workout-plans/${planId}/complete`, { exerciseId, date }).then((r) => r.data),
  workoutHistory: () => api.get('/ai/workout-history').then((r) => r.data.history),

  scanFood: (file) => api.post('/ai/food/scan', toFormData({ image: file })).then((r) => r.data),
  searchFood: (q) => api.get('/ai/food/search', { params: { q } }).then((r) => r.data.foods),
  barcode: (code) => api.get(`/ai/food/barcode/${code}`).then((r) => r.data.product),
  addFoodLogs: (entries, date) => api.post('/ai/food/logs', { entries, date }).then((r) => r.data.logs),
  deleteFoodLog: (id) => api.delete(`/ai/food/logs/${id}`).then((r) => r.data),
  tracker: (date) => api.get('/ai/tracker', { params: { date } }).then((r) => r.data),
  addWater: (amountMl) => api.post('/ai/water', { amountMl }).then((r) => r.data),

  progress: () => api.get('/ai/progress').then((r) => r.data.entries),
  addProgress: (values) => api.post('/ai/progress', toFormData(values)).then((r) => r.data),
  analyzeProgress: (id) => api.post(`/ai/progress/${id}/analyze`).then((r) => r.data.entry),
  deleteProgress: (id) => api.delete(`/ai/progress/${id}`).then((r) => r.data),
  progressPhotoUrl: (id) => `/api/ai/progress/${id}/photo`,

  todayCheckin: () => api.get('/ai/checkins/today').then((r) => r.data.checkin),
  checkins: () => api.get('/ai/checkins').then((r) => r.data.checkins),
  submitCheckin: (values) => api.post('/ai/checkins/today', values).then((r) => r.data.checkin),

  weeklyReport: (start) => api.get('/ai/reports/weekly', { params: { start } }).then((r) => r.data.report),
  weeklyInsights: (start) => api.post('/ai/reports/weekly/insights', null, { params: { start } }).then((r) => r.data.insights),

  health: () => api.get('/ai/admin/health').then((r) => r.data),
};
