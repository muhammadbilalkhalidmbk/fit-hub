import { api } from '../lib/api';

export const couponService = {
  /** Returns `{ coupon, discount }` or throws with a reason. */
  validate: (code, subtotal) => api.post('/coupons/validate', { code, subtotal }).then((r) => r.data),

  list: () => api.get('/coupons').then((r) => r.data.coupons),
  create: (values) => api.post('/coupons', values).then((r) => r.data.coupon),
  update: (id, values) => api.patch(`/coupons/${id}`, values).then((r) => r.data.coupon),
  remove: (id) => api.delete(`/coupons/${id}`).then((r) => r.data),
};
