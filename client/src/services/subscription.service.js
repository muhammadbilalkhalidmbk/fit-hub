import { api, toFormData } from '../lib/api';

export const subscriptionService = {
  /** Returns `{ subscriptions, current }` for the logged-in customer. */
  mine: () => api.get('/subscriptions/mine').then((r) => r.data),
  create: (values) => api.post('/subscriptions', toFormData(values)).then((r) => r.data.subscription),
  receiptUrl: (id) => `/api/subscriptions/${id}/receipt`,

  list: (params) => api.get('/subscriptions', { params }).then((r) => r.data.subscriptions),
  approve: (id) => api.patch(`/subscriptions/${id}/approve`).then((r) => r.data.subscription),
  reject: (id, reason) => api.patch(`/subscriptions/${id}/reject`, { reason }).then((r) => r.data.subscription),
};
