import { Seller } from '../models/Seller.js';
import { User } from '../models/User.js';

/** Ids of deactivated accounts with the given role. */
export const inactiveUserIds = (role) => User.find({ role, isActive: false }).distinct('_id');

/** Sellers whose products may be shown and sold: approved, with an active account. */
export async function visibleSellerIds() {
  return Seller.find({ isApproved: true, user: { $nin: await inactiveUserIds('seller') } }).distinct('_id');
}
