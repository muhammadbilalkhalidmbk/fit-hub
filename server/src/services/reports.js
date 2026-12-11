import { toCsv } from '../utils/csv.js';

export const ORDER_EXPORT_COLUMNS = [
  { key: 'id', header: 'Order ID' },
  { key: 'date', header: 'Date' },
  { key: 'customer', header: 'Customer' },
  { key: 'email', header: 'Email' },
  { key: 'status', header: 'Status' },
  { key: 'items', header: 'Items' },
  { key: 'subtotal', header: 'Subtotal' },
  { key: 'discount', header: 'Discount' },
  { key: 'total', header: 'Total' },
  { key: 'coupon', header: 'Coupon' },
];

/** Flattens one order (with its customer populated) into a CSV row. */
export function orderToRow(order) {
  return {
    id: String(order._id),
    date: new Date(order.createdAt).toISOString().slice(0, 10),
    customer: order.user?.name ?? '',
    email: order.user?.email ?? '',
    status: order.status,
    items: order.items.reduce((sum, item) => sum + item.quantity, 0),
    subtotal: order.subtotal,
    discount: order.discount,
    total: order.total,
    coupon: order.couponCode,
  };
}

/** CSV report of orders, newest first as supplied by the caller. */
export const ordersToCsv = (orders) => toCsv(orders.map(orderToRow), ORDER_EXPORT_COLUMNS);
