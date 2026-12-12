import { api, toFormData } from '../lib/api';

export const trainerService = {
  list: (params) => api.get('/trainers', { params }).then((r) => r.data.trainers),
  get: (id) => api.get(`/trainers/${id}`).then((r) => r.data),

  updateMine: (values) => api.patch('/trainers/me', toFormData(values)).then((r) => r.data.profile),

  setApproval: (id, isApproved) =>
    api.patch(`/trainers/${id}/approval`, { isApproved }).then((r) => r.data.trainer),
  remove: (id) => api.delete(`/trainers/${id}`).then((r) => r.data),
};
