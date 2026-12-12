import { api } from '../lib/api';

export const adminService = {
  stats: () => api.get('/admin/stats').then((r) => r.data),
  customers: () => api.get('/admin/customers').then((r) => r.data.customers),
  customer: (id) => api.get(`/admin/customers/${id}`).then((r) => r.data),
  setUserStatus: (id, isActive) => api.patch(`/admin/users/${id}/status`, { isActive }).then((r) => r.data.user),
};
