/** Shared enums used by models, validators and controllers. */

export const ROLES = ['customer', 'trainer', 'seller', 'admin'];

export const AVAILABILITY = ['online', 'in-person', 'both'];

export const PRODUCT_CATEGORIES = ['supplement', 'equipment', 'accessory', 'apparel'];

export const PAYMENT_METHODS = ['jazzcash', 'easypaisa', 'bank'];

export const SUBSCRIPTION_STATUS = ['pending', 'active', 'rejected'];

export const ORDER_ITEM_STATUS = ['pending', 'shipped', 'delivered', 'cancelled'];

/** Which status an order item may move to from its current status. */
export const ORDER_ITEM_TRANSITIONS = {
  pending: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

export const BOOKING_STATUS = ['pending', 'confirmed', 'completed', 'cancelled', 'declined'];

export const SESSION_MODES = ['online', 'in-person'];

export const LOW_STOCK_THRESHOLD = 10;
