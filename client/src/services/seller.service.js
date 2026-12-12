import { api } from '../lib/api';

export const sellerService = {
  list: () => api.get('/sellers').then((r) => r.data.sellers),
  setApproval: (id, isApproved) =>
    api.patch(`/sellers/${id}/approval`, { isApproved }).then((r) => r.data.seller),

  myStats: () => api.get('/sellers/me/stats').then((r) => r.data),
  updateMine: (values) => api.patch('/sellers/me', values).then((r) => r.data.profile),
};
