import { api } from '../lib/api';

export const planService = {
  list: (params) => api.get('/plans', { params }).then((r) => r.data.plans),
  get: (id) => api.get(`/plans/${id}`).then((r) => r.data.plan),

  create: (values) => api.post('/plans', values).then((r) => r.data.plan),
  update: (id, values) => api.patch(`/plans/${id}`, values).then((r) => r.data.plan),
  remove: (id) => api.delete(`/plans/${id}`).then((r) => r.data),
};
