import { api, toFormData } from '../lib/api';

export const gymService = {
  list: (params) => api.get('/gyms', { params }).then((r) => r.data.gyms),
  cities: () => api.get('/gyms/cities').then((r) => r.data.cities),
  get: (id) => api.get(`/gyms/${id}`).then((r) => r.data),

  create: (values) => api.post('/gyms', toFormData(values)).then((r) => r.data.gym),
  update: (id, values) => api.patch(`/gyms/${id}`, toFormData(values)).then((r) => r.data.gym),
  remove: (id) => api.delete(`/gyms/${id}`).then((r) => r.data),
};
