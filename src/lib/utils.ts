import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { BusinessType, DishLabel, FoodType, MenuThemeId } from '@/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function formatCurrency(amount: number, currency = 'INR'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(safe);
  } catch {
    return `₹${safe.toFixed(safe % 1 === 0 ? 0 : 2)}`;
  }
}

export function generateRegistrationNumber(): string {
  const year = new Date().getFullYear();
  const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let suffix = '';
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  for (let i = 0; i < bytes.length; i++) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `MM-${year}-${suffix}`;
}

export function generatePublicCode(length = 10): string {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let code = '';
  for (let i = 0; i < bytes.length; i++) {
    code += alphabet[bytes[i] % alphabet.length];
  }
  return code;
}

export function getPublicBaseUrl(): string {
  const configured = import.meta.env.VITE_PUBLIC_APP_URL as string | undefined;
  if (configured && configured.trim().length > 0) {
    return configured.replace(/\/+$/, '');
  }
  return window.location.origin;
}

export function getPublicQrUrl(publicCode: string): string {
  return `${getPublicBaseUrl()}/qr/${publicCode}`;
}

export function getPublicMenuUrl(restaurantSlug: string, menuSlug: string): string {
  return `${getPublicBaseUrl()}/r/${restaurantSlug}/${menuSlug}`;
}

export const BUSINESS_TYPE_LABELS: Record<BusinessType, string> = {
  restaurant: 'Restaurant',
  hotel: 'Hotel',
  cafe: 'Café',
  bakery: 'Bakery',
  juice_shop: 'Juice Shop',
  food_truck: 'Food Truck',
  other: 'Other Food Business',
};

export const FOOD_TYPE_META: Record<FoodType, { label: string; color: string; dot: string }> = {
  veg: { label: 'Veg', color: 'border-emerald-600 text-emerald-700', dot: 'bg-emerald-600' },
  non_veg: { label: 'Non-Veg', color: 'border-red-600 text-red-700', dot: 'bg-red-600' },
  egg: { label: 'Egg', color: 'border-amber-600 text-amber-700', dot: 'bg-amber-600' },
  vegan: { label: 'Vegan', color: 'border-teal-600 text-teal-700', dot: 'bg-teal-600' },
  other: { label: 'Other', color: 'border-slate-400 text-slate-600', dot: 'bg-slate-400' },
};

export const DISH_LABEL_META: Record<DishLabel, { label: string; className: string }> = {
  bestseller: { label: 'Bestseller', className: 'bg-amber-100 text-amber-800 border-amber-200' },
  new: { label: 'New', className: 'bg-blue-100 text-blue-800 border-blue-200' },
  chefs_special: { label: "Chef's Special", className: 'bg-purple-100 text-purple-800 border-purple-200' },
  spicy: { label: 'Spicy', className: 'bg-red-100 text-red-800 border-red-200' },
};

export const MENU_THEMES: Record<
  MenuThemeId,
  { name: string; description: string; bg: string; card: string; text: string; accent: string; muted: string; border: string }
> = {
  classic: {
    name: 'Classic',
    description: 'Clean white menu with navy accents',
    bg: 'bg-slate-50',
    card: 'bg-white',
    text: 'text-slate-900',
    accent: '#2B2A7B',
    muted: 'text-slate-500',
    border: 'border-slate-200',
  },
  minimal: {
    name: 'Minimal',
    description: 'Ultra-clean monochrome editorial style',
    bg: 'bg-white',
    card: 'bg-white',
    text: 'text-zinc-900',
    accent: '#18181B',
    muted: 'text-zinc-500',
    border: 'border-zinc-200',
  },
  premium: {
    name: 'Premium',
    description: 'Warm ivory canvas with refined gold accents',
    bg: 'bg-stone-100',
    card: 'bg-stone-50',
    text: 'text-stone-900',
    accent: '#92400E',
    muted: 'text-stone-500',
    border: 'border-stone-200',
  },
  cafe: {
    name: 'Café',
    description: 'Cozy espresso tones for coffee shops & bakeries',
    bg: 'bg-amber-50/50',
    card: 'bg-white',
    text: 'text-amber-950',
    accent: '#78350F',
    muted: 'text-amber-800/70',
    border: 'border-amber-200/70',
  },
  dark: {
    name: 'Dark',
    description: 'Sleek evening dining dark mode menu',
    bg: 'bg-slate-950',
    card: 'bg-slate-900',
    text: 'text-slate-50',
    accent: '#E5252B',
    muted: 'text-slate-400',
    border: 'border-slate-800',
  },
  traditional: {
    name: 'Traditional',
    description: 'Rich crimson accents inspired by heritage kitchens',
    bg: 'bg-orange-50/40',
    card: 'bg-white',
    text: 'text-stone-900',
    accent: '#B91C1C',
    muted: 'text-stone-600',
    border: 'border-orange-200/70',
  },
};

export const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const COMMON_TIMEZONES = [
  'Asia/Kolkata',
  'Asia/Dubai',
  'Asia/Singapore',
  'Europe/London',
  'Europe/Paris',
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'Australia/Sydney',
  'UTC',
];

export const COMMON_CURRENCIES = [
  { code: 'INR', symbol: '₹', label: 'INR (₹) — Indian Rupee' },
  { code: 'USD', symbol: '$', label: 'USD ($) — US Dollar' },
  { code: 'EUR', symbol: '€', label: 'EUR (€) — Euro' },
  { code: 'GBP', symbol: '£', label: 'GBP (£) — British Pound' },
  { code: 'AED', symbol: 'د.إ', label: 'AED — UAE Dirham' },
  { code: 'SGD', symbol: 'S$', label: 'SGD — Singapore Dollar' },
];
