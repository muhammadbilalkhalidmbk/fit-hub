import { api } from '../lib/api';

export const orderService = {
  create: (values) => api.post('/orders', values).then((r) => r.data.order),
  mine: () => api.get('/orders/mine').then((r) => r.data.orders),
  cancel: (id) => api.patch(`/orders/${id}/cancel`).then((r) => r.data.order),

  forSeller: () => api.get('/orders/seller').then((r) => r.data.orders),
  list: (params) => api.get('/orders', { params }).then((r) => r.data.orders),
  updateStatus: (id, status) => api.patch(`/orders/${id}/status`, { status }).then((r) => r.data.order),
};
