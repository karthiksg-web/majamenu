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
  /** Optional customer self-ordering from QR menus (OFF by default) */
  qrOrderingEnabled?: boolean;
  /** Allow Pay at Counter / Table cash or counter UPI (ON by default when ordering enabled) */
  payAtCounterEnabled?: boolean;
  /** Optional restaurant UPI VPA (e.g. sisyaacafe@okaxis) for 0%-fee direct UPI payments */
  upiId?: string;
  upiPayeeName?: string;
  /** Countdown window (in minutes) shown on the customer Direct UPI QR payment screen (default 5) */
  upiTimeoutMinutes?: number;
  /** Default GST % shown on QR checkout & new counter orders */
  defaultTaxPercent?: number;
  createdAt: number;
  updatedAt: number;
}

export interface RestaurantMember {
  id: string;
  restaurantId: string;
  restaurantName?: string;
  userId?: string;
  sourceInviteId?: string;
  email: string;
  displayName: string;
  role: StaffPermissionRole;
  status: 'invited' | 'active' | 'claimed' | 'revoked';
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

export interface LocalizedText {
  name?: string;
  description?: string;
}

export interface DishVariant {
  name: string;
  price: number;
}

export interface Menu {
  id: string;
  restaurantId: string;
  restaurantSlug: string;
  name: string;
  slug: string;
  description: string;
  language: string;
  translations?: Record<string, LocalizedText>;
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
  translations?: Record<string, LocalizedText>;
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
  translations?: Record<string, LocalizedText>;
  price: number;
  variants?: DishVariant[];
  isSpecial?: boolean;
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

export type PrinterRole = 'both' | 'owner' | 'kitchen' | 'bar' | 'other';

export type PrinterConnectionType = 'browser' | 'webusb' | 'webbluetooth' | 'network';

export type ThermalPaperWidth = 58 | 80;

export interface ThermalPrinter {
  id: string;
  restaurantId: string;
  name: string;
  role: PrinterRole;
  connectionType: PrinterConnectionType;
  paperWidth: ThermalPaperWidth;
  isEnabled: boolean;
  isDefault: boolean;
  copies: number;
  autoCut: boolean;
  openCashDrawer: boolean;
  showPricesOnKitchen: boolean;
  /** Empty array means all categories route to this printer */
  categoryFilterNames: string[];
  usbVendorId?: number;
  usbProductId?: number;
  bluetoothDeviceName?: string;
  networkHost?: string;
  networkPort?: number;
  bridgeUrl?: string;
  headerNote?: string;
  footerNote?: string;
  createdAt: number;
  updatedAt: number;
}

export interface PrintableOrderItem {
  name: string;
  quantity: number;
  unitPrice: number;
  category?: string;
  portion?: string;
  notes?: string;
}

export interface PrintableTicket {
  orderNumber: string;
  tableLabel?: string;
  orderType: 'Dine-In' | 'Takeaway' | 'Counter';
  customerName?: string;
  createdAt: number;
  items: PrintableOrderItem[];
  taxPercent?: number;
  discountAmount?: number;
  notes?: string;
  paymentMethod?: OrderPaymentMethod;
  paymentStatus?: OrderPaymentStatus;
}

export type OrderStatus = 'pending' | 'new' | 'preparing' | 'ready' | 'completed' | 'cancelled';

export type OrderSource = 'staff' | 'customer_qr';

export type OrderPaymentMethod = 'counter' | 'upi';

export type OrderPaymentStatus = 'unpaid' | 'paid';

export interface OrderRecord {
  id: string;
  restaurantId: string;
  orderNumber: string;
  source?: OrderSource;
  orderType: 'Dine-In' | 'Takeaway' | 'Counter';
  tableLabel?: string;
  customerName?: string;
  notes?: string;
  items: PrintableOrderItem[];
  subtotal: number;
  taxPercent: number;
  discountAmount: number;
  total: number;
  status: OrderStatus;
  paymentMethod?: OrderPaymentMethod;
  paymentStatus?: OrderPaymentStatus;
  paymentExpiresAt?: number;
  printedPrinters: string[];
  createdByUid: string;
  createdByName: string;
  createdAt: number;
  updatedAt: number;
}
