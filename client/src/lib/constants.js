import {
  Activity,
  Bot,
  Building2,
  CalendarDays,
  Camera,
  ChartLine,
  ClipboardCheck,
  ClipboardList,
  Crown,
  Dumbbell,
  House,
  LayoutDashboard,
  Package,
  Receipt,
  Salad,
  ShoppingBag,
  Sparkles,
  Store,
  Tag,
  UserRound,
  UserRoundCog,
  Users,
} from 'lucide-react';

/** Main site navigation (desktop bar + mobile menu). */
export const PUBLIC_NAV = [
  { to: '/', label: 'Home', icon: House, description: 'Back to the start', end: true },
  { to: '/gyms', label: 'Gyms', icon: Building2, description: 'Partner gyms in your city' },
  { to: '/trainers', label: 'Trainers', icon: UserRound, description: 'Book certified coaches' },
  { to: '/shop', label: 'Shop', icon: ShoppingBag, description: 'Supplements & gear' },
  { to: '/membership', label: 'Membership', icon: Crown, description: 'One plan, every gym' },
  { to: '/coach', label: 'AI Coach', icon: Sparkles, description: 'Smart nutrition & training help' },
];

/** Where each role lands after logging in. */
export const ROLE_HOME = {
  customer: '/account',
  trainer: '/trainer',
  seller: '/seller',
  admin: '/admin',
};

export const ROLE_LABELS = {
  customer: 'Member',
  trainer: 'Trainer',
  seller: 'Seller',
  admin: 'Admin',
};

export const PRODUCT_CATEGORIES = [
  { value: 'supplement', label: 'Supplements' },
  { value: 'equipment', label: 'Equipment' },
  { value: 'accessory', label: 'Accessories' },
  { value: 'apparel', label: 'Apparel' },
];

export const CATEGORY_LABEL = Object.fromEntries(PRODUCT_CATEGORIES.map((c) => [c.value, c.label]));

export const AVAILABILITY_OPTIONS = [
  { value: 'both', label: 'Online & in-person' },
  { value: 'online', label: 'Online only' },
  { value: 'in-person', label: 'In-person only' },
];

export const AVAILABILITY_LABEL = Object.fromEntries(AVAILABILITY_OPTIONS.map((a) => [a.value, a.label]));

/**
 * Manual payment accounts shown on the membership checkout page.
 * Replace the placeholder details with your real business accounts.
 */
export const PAYMENT_METHODS = [
  { value: 'jazzcash', label: 'JazzCash', account: '0300 0000000', holder: 'FitHub Memberships' },
  { value: 'easypaisa', label: 'Easypaisa', account: '0300 0000000', holder: 'FitHub Memberships' },
  { value: 'bank', label: 'Bank transfer', account: 'PK00 BANK 0000 0000 0000 0000', holder: 'FitHub (Pvt) Ltd' },
];

export const PAYMENT_LABEL = Object.fromEntries(PAYMENT_METHODS.map((p) => [p.value, p.label]));

export const LOW_STOCK_THRESHOLD = 10;
export const FREE_SHIPPING_NOTE = 'Free delivery across Pakistan · Cash on delivery';

/** Sidebar navigation for each dashboard. */
export const DASHBOARD_NAV = {
  customer: [
    { to: '/account', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/account/bookings', label: 'My sessions', icon: CalendarDays },
    { to: '/account/orders', label: 'My orders', icon: ShoppingBag },
    { to: '/account/membership', label: 'Membership', icon: Crown },
    { to: '/account/profile', label: 'Profile', icon: UserRound },
    { section: 'AI Coach' },
    { to: '/account/coach', label: 'Coach overview', icon: Sparkles, end: true },
    { to: '/account/coach/chat', label: 'Coach chat', icon: Bot },
    { to: '/account/coach/nutrition', label: 'Nutrition tracker', icon: Camera },
    { to: '/account/coach/diet', label: 'Diet planner', icon: Salad },
    { to: '/account/coach/workouts', label: 'Workout planner', icon: Dumbbell },
    { to: '/account/coach/progress', label: 'Body progress', icon: ChartLine },
    { to: '/account/coach/checkins', label: 'Daily check-in', icon: ClipboardCheck, badge: 'checkin' },
    { to: '/account/coach/reports', label: 'Weekly report', icon: ClipboardList },
    { to: '/account/coach/profile', label: 'Fitness profile', icon: UserRoundCog },
  ],
  trainer: [
    { to: '/trainer', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/trainer/bookings', label: 'Bookings', icon: CalendarDays },
    { to: '/trainer/profile', label: 'Profile', icon: UserRound },
  ],
  seller: [
    { to: '/seller', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/seller/products', label: 'Products', icon: Package },
    { to: '/seller/orders', label: 'Orders', icon: ClipboardList },
    { to: '/seller/profile', label: 'Profile', icon: UserRound },
  ],
  admin: [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/admin/memberships', label: 'Memberships', icon: Crown, badge: 'subscriptions' },
    { to: '/admin/trainers', label: 'Trainers', icon: UserRound, badge: 'trainers' },
    { to: '/admin/sellers', label: 'Sellers', icon: Store, badge: 'sellers' },
    { to: '/admin/customers', label: 'Customers', icon: Users },
    { to: '/admin/orders', label: 'Orders', icon: Receipt },
    { to: '/admin/products', label: 'Products', icon: Package },
    { to: '/admin/gyms', label: 'Gyms', icon: Building2 },
    { to: '/admin/plans', label: 'Plans', icon: Crown },
    { to: '/admin/coupons', label: 'Coupons', icon: Tag },
    { to: '/admin/ai', label: 'AI monitoring', icon: Activity },
    { to: '/admin/profile', label: 'Profile', icon: UserRound },
  ],
};
