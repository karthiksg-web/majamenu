# Database Design — Cloud Firestore

MenuMedia standardizes on **Firebase Authentication**, **Cloud Firestore**, and **Firebase Storage** (replacing the earlier draft SQL/RLS mentions in the spec).

## Collections

### `users/{uid}`
- `uid`: string (Firebase Auth UID)
- `email`: string
- `displayName`: string
- `registrationNumber`: string (unique human-readable ID, e.g. `MM-2026-AB12CD`)
- `role`: `'owner' | 'staff' | 'superadmin'` (protected from self-escalation in rules)
- `createdAt`, `updatedAt`: epoch ms

### `registration_numbers/{regNumber}`
- `registrationNumber`: string
- `email`: string
- `ownerId`: string (Auth UID)
- `createdAt`: epoch ms

> Used in MVP for login by Registration Number. For hardened production deployments, replace direct client `get` with a callable Firebase Cloud Function to avoid email lookup enumeration.

### `slugs/{slug}`
- `slug`: string (globally unique)
- `restaurantId`: string
- `ownerId`: string
- `createdAt`: epoch ms

### `restaurants/{restaurantId}`
- `id`, `ownerId`, `registrationNumber`
- `name`, `slug`, `businessType`, `description`
- `logoUrl`, `coverUrl`
- `phone`, `whatsapp`, `address`, `city`, `state`, `country`
- `timezone` (default `Asia/Kolkata`), `currency` (default `INR`)
- `openingHours`, `socialLinks`
- `appearance`: `{ theme, primaryColor, backgroundColor, fontPairing, cardLayout, imageAspectRatio }`
- `isSuspended`: boolean (only modifiable by superadmin)
- `createdAt`, `updatedAt`: epoch ms

### `restaurant_members/{restaurantId}_{userId}` (Phase 2 Staff)
- `id`, `restaurantId`, `userId`, `email`, `displayName`
- `role`: `'owner' | 'menu_editor' | 'availability_manager' | 'analytics_viewer'`
- `status`: `'invited' | 'active' | 'revoked'`
- `createdAt`: epoch ms

### `menus/{menuId}`
- `id`, `restaurantId`, `restaurantSlug`
- `name`, `slug`, `description`, `language`, `theme`, `coverUrl`
- `isPublished`: boolean (default `false`)
- `isActive`: boolean (default `false`)
- `scheduleEnabled`: boolean (default `false`)
- `schedule`: `{ days: number[], startTime: string, endTime: string } | null`
- `createdAt`, `updatedAt`: epoch ms

### `categories/{categoryId}`
- `id`, `menuId`, `restaurantId`
- `name`, `description`, `imageUrl`, `sortOrder`, `isVisible`
- `createdAt`, `updatedAt`: epoch ms

### `menu_items/{itemId}`
- `id`, `menuId`, `restaurantId`, `categoryId`
- `name`, `description`, `price` (numeric >= 0), `imageUrl`
- `foodType`: `'veg' | 'non_veg' | 'egg' | 'vegan' | 'other'`
- `isAvailable`: boolean
- `labels`: `('bestseller' | 'new' | 'chefs_special' | 'spicy')[]`
- `allergens`: string[]
- `prepTimeMinutes`, `portionDetails`, `sortOrder`
- `createdAt`, `updatedAt`: epoch ms

### `qr_codes/{publicCode}`
- `publicCode`: string (random, non-guessable)
- `menuId`, `restaurantId`, `restaurantSlug`, `menuSlug`, `label`
- `isRevoked`: boolean
- `scanCount`: number
- `createdAt`, `updatedAt`: epoch ms

### `menu_views/{viewId}`
- Privacy-conscious aggregate records: `{ restaurantId, menuId, qrCode, dateKey (YYYY-MM-DD), createdAt }`
- No raw IP addresses or personal customer identifiers are stored.

### `printers/{printerId}`
- `id`, `restaurantId`, `name`
- `role`: `'owner' | 'kitchen' | 'bar' | 'other'` (supports multiple thermal printers per restaurant — e.g. 1+ Owner Receipt, 1+ Kitchen KOT)
- `connectionType`: `'browser' | 'webusb' | 'webbluetooth' | 'network'`
- `paperWidth`: `58 | 80` (mm)
- `isEnabled`, `isDefault`, `copies`, `autoCut`, `openCashDrawer`, `showPricesOnKitchen`
- `categoryFilterNames`: string[] (empty = route all categories)
- Optional hardware fields: `usbVendorId`, `usbProductId`, `bluetoothDeviceName`, `networkHost`, `networkPort`, `bridgeUrl`
- Optional receipt notes: `headerNote`, `footerNote`
- `createdAt`, `updatedAt`: epoch ms

### `orders/{orderId}`
- `id`, `restaurantId`, `orderNumber` (e.g. `ORD-4821`)
- `orderType`: `'Dine-In' | 'Takeaway' | 'Counter'`
- `tableLabel`, `customerName`, `notes`
- `items`: `{ name, quantity, unitPrice, category?, portion?, notes? }[]`
- `subtotal`, `taxPercent`, `discountAmount`, `total`
- `status`: `'new' | 'preparing' | 'ready' | 'completed' | 'cancelled'`
- `printedPrinters`: string[] (audit of which thermal printers received tickets)
- `createdByUid`, `createdByName`, `createdAt`, `updatedAt`

### `abuse_reports/{reportId}`
- Public create, superadmin read/manage.

## Indexes

Composite indexes are defined in `firestore.indexes.json` for owner restaurant listings, menu queries, category/item sorting, slug resolution, and analytics date ranges.
