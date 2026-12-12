import { api } from '../lib/api';

export const bookingService = {
  create: (values) => api.post('/bookings', values).then((r) => r.data.booking),
  mine: () => api.get('/bookings/mine').then((r) => r.data.bookings),
  forTrainer: () => api.get('/bookings/trainer').then((r) => r.data.bookings),
  updateStatus: (id, status) => api.patch(`/bookings/${id}/status`, { status }).then((r) => r.data.booking),
  review: (id, values) => api.post(`/bookings/${id}/review`, values).then((r) => r.data.review),
};
