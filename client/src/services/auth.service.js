import { api, toFormData } from '../lib/api';

export const authService = {
  me: () => api.get('/auth/me').then((r) => r.data),
  login: (credentials) => api.post('/auth/login', credentials).then((r) => r.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),

  registerCustomer: (values) => api.post('/auth/register', values).then((r) => r.data),
  registerTrainer: (values) => api.post('/auth/register/trainer', toFormData(values)).then((r) => r.data),
  registerSeller: (values) => api.post('/auth/register/seller', values).then((r) => r.data),

  updateMe: (values) => api.patch('/auth/me', values).then((r) => r.data.user),
  changePassword: (values) => api.patch('/auth/password', values).then((r) => r.data),
};
