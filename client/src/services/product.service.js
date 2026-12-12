import { api, toFormData } from '../lib/api';

export const productService = {
  /** Returns `{ products, pagination }`. */
  list: (params) => api.get('/products', { params }).then((r) => r.data),
  get: (id) => api.get(`/products/${id}`).then((r) => r.data),
  mine: () => api.get('/products/mine').then((r) => r.data.products),

  create: (values) => api.post('/products', toFormData(values)).then((r) => r.data.product),
  update: (id, values) => api.patch(`/products/${id}`, toFormData(values)).then((r) => r.data.product),
  remove: (id) => api.delete(`/products/${id}`).then((r) => r.data),
};
