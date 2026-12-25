export type UserRole = 'owner' | 'staff' | 'superadmin';

export type StaffPermissionRole =
  | 'owner'
  | 'menu_editor'
  | 'availability_manager'
  | 'analytics_viewer';

export type BusinessType =
  | 'restaurant'
  | 'hotel'
  | 'cafe'
  | 'bakery'
  | 'juice_shop'
  | 'food_truck'
  | 'other';

export type MenuThemeId =
  | 'classic'
  | 'minimal'
  | 'premium'
  | 'cafe'
  | 'dark'
  | 'traditional';

export type FoodType = 'veg' | 'non_veg' | 'egg' | 'vegan' | 'other';

export type DishLabel = 'bestseller' | 'new' | 'chefs_special' | 'spicy';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  registrationNumber: string;
  role: UserRole;
  createdAt: number;
  updatedAt: number;
}

export interface RestaurantSocialLinks {
  instagram?: string;
  facebook?: string;
  website?: string;
  mapsUrl?: string;
}

export interface RestaurantAppearance {
  theme: MenuThemeId;
  primaryColor: string;
  backgroundColor: string;
  fontPairing: 'modern' | 'classic' | 'playful';
  cardLayout: 'list' | 'grid';
  imageAspectRatio: 'square' | 'landscape';
}

export interface Restaurant {
  id: string;
  ownerId: string;
  registrationNumber: string;
  name: string;
  slug: string;
  businessType: BusinessType;
  description: string;
  logoUrl?: string;
  coverUrl?: string;
  phone: string;
  whatsapp?: string;
  address: string;
  city: string;
  state: string;
  country: string;
  timezone: string;
  currency: string;
  openingHours?: string;
  socialLinks?: RestaurantSocialLinks;
  appearance: RestaurantAppearance;
  isSuspended: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface RestaurantMember {
  id: string;
  restaurantId: string;
  userId?: string;
  email: string;
  displayName: string;
  role: StaffPermissionRole;
  status: 'invited' | 'active' | 'revoked';
  createdAt: number;
}

export interface MenuSchedule {
  /** 0 = Sunday, 1 = Monday, ..., 6 = Saturday */
  days: number[];
  /** 24h HH:mm format in restaurant's timezone */
  startTime: string;
  /** 24h HH:mm format in restaurant's timezone */
  endTime: string;
}

export interface Menu {
  id: string;
  restaurantId: string;
  restaurantSlug: string;
  name: string;
  slug: string;
  description: string;
  language: string;
  theme: MenuThemeId;
  coverUrl?: string;
  isPublished: boolean;
  isActive: boolean;
  scheduleEnabled: boolean;
  schedule: MenuSchedule | null;
  createdAt: number;
  updatedAt: number;
}

export interface Category {
  id: string;
  menuId: string;
  restaurantId: string;
  name: string;
  description: string;
  imageUrl?: string;
  sortOrder: number;
  isVisible: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface MenuItem {
  id: string;
  menuId: string;
  restaurantId: string;
  categoryId: string;
  name: string;
  description: string;
  price: number;
  imageUrl?: string;
  foodType: FoodType;
  isAvailable: boolean;
  labels: DishLabel[];
  allergens: string[];
  prepTimeMinutes?: number;
  portionDetails?: string;
  sortOrder: number;
  createdAt: number;
  updatedAt: number;
}

export interface QRCodeRecord {
  publicCode: string;
  menuId: string;
  restaurantId: string;
  restaurantSlug: string;
  menuSlug: string;
  label: string;
  isRevoked: boolean;
  scanCount: number;
  createdAt: number;
  updatedAt: number;
}

export interface MenuViewRecord {
  id?: string;
  restaurantId: string;
  menuId: string;
  qrCode?: string;
  dateKey: string; // YYYY-MM-DD
  createdAt: number;
}

export interface AbuseReport {
  id: string;
  restaurantSlug?: string;
  menuSlug?: string;
  reason: string;
  status: 'open' | 'reviewed' | 'resolved';
  createdAt: number;
}

export type VisibilityReason =
  | 'visible'
  | 'restaurant_suspended'
  | 'draft_unpublished'
  | 'manually_inactive'
  | 'outside_schedule'
  | 'qr_revoked';

export interface VisibilityResult {
  visible: boolean;
  reason: VisibilityReason;
  publicTitle: string;
  publicMessage: string;
  ownerLabel: string;
  nextAvailability?: string;
}
