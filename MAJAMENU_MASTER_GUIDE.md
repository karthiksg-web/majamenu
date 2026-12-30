# Maja Menu — Complete Project, Technical & Marketing Guide

> **Tagline:** *Your menu. One scan away.*  
> **Live App:** https://majamenu.web.app  
> **GitHub Repository:** https://github.com/karthiksg-web/majamenu  
> **Firebase Project:** `majamenu-6` (Hosting site: `majamenu`, Spark free plan)  
> **Creator / Author:** **Karthik Sulakhe**  
> **Contribute / Support / Partnerships:** [projects.karthiksulakhe@gmail.com](mailto:projects.karthiksulakhe@gmail.com)  
> **License:** MIT License (Free & Open Source)  
> **Last Updated:** 2026-12-30 (latest commit `1fea5ef`)

---

## 1. Executive Summary

**Maja Menu** is a free, open-source, mobile-first **QR Digital Menu, Table Ordering, Thermal Printing (Bill + KOT) & Analytics Platform** built for restaurants, hotels, cafés, bakeries, juice shops, food trucks, and small food businesses.

A business sets up its menu once, prints a **permanent QR code**, and updates dishes, prices, sold-out status, photos, or serving hours anytime — **without ever reprinting QR codes**. Customers scan with any phone camera and view a fast, ad-free, zero-login live menu (and optionally place table orders that ring out loud on the owner's dashboard and print directly to 58mm / 80mm thermal printers).

### Why Maja Menu Stands Out
- **Zero subscription fees, zero ads on customer menus, zero payment gateway commissions.**
- **Works for both 1-printer small cafés/hotels and multi-printer restaurants** (combo **Bill + KOT on 1 printer**, or separate Owner Receipt / Kitchen KOT / Bar KOT printers).
- **2-minute menu onboarding** via **JSON Import + built-in AI Photo-to-JSON prompt** + **one-tap manual dish photo uploads**.
- **Real-time QR order sound alerts** across the entire owner dashboard so staff never miss an incoming order.
- **Pay at Counter / Counter UPI only** — simple, practical, zero gateway setup or KYC delays.
- **100% Free-Tier Friendly** — runs on Firebase's free Spark plan with inline compressed WebP images (no credit card required).

---

## 2. The Problem & Our Solution

| Traditional Problem | How Maja Menu Solves It |
| --- | --- |
| Reprinting paper menus every time prices or items change | Permanent `/qr/:publicCode` QR codes always load the latest live menu |
| Slow PDF menus that force customers to pinch & zoom | Fast, mobile-first, searchable menu with dietary/allergen filters & themes |
| Typing 100+ dishes takes hours | Upload/paste JSON + built-in AI prompt converts a printed menu photo in ~2 minutes |
| Small cafés/hotels can't afford separate Kitchen + Counter printers | **Bill + KOT (1 Printer)** combo mode prints both slips on one 58mm/80mm printer |
| Missed online table orders when staff step away | Loud Web Audio notification chime across every dashboard page + pulsing badge |
| Complicated payment gateways, KYC, and 2–3% commission | Simple **Pay at Counter / Counter UPI** — customers pay Cash or UPI at the bill counter |
| Paid SaaS subscriptions lock small businesses into monthly fees | Free & open source (MIT), runs on Firebase Spark free tier, full JSON backups anytime |

---

## 3. Target Audience & Ideal Customer Personas

1. **Small Cafés, Tea Shops & Juice Bars**
   - Need: 1 quick QR menu, 1 thermal printer doing both Bill + KOT, fast sold-out toggles, zero monthly fees.
2. **Small & Mid-Size Hotels / Family Restaurants**
   - Need: Multiple menus (Breakfast, Lunch, Dinner, Specials) with time schedules, multi-language support (English, Kannada, Hindi), table ordering, Owner Bill + Kitchen/Bar KOT printing.
3. **Bakeries, Cloud Kitchens & Food Trucks**
   - Need: Easy price edits, dish photo showcases, mobile PWA management from any Android/iPhone, WhatsApp/Call/Directions buttons.
4. **Local Digital Agencies & Freelancers**
   - Need: White-label-ready MIT open-source codebase they can self-host or deploy for local restaurant clients in minutes.

---

## 4. Complete Feature Inventory (100% Live in Repo)

### A. Public Customer QR Menu (`/r/:restaurantSlug/:menuSlug` & `/qr/:qrCodeId`)
- Zero login, zero app install, zero ads, ultra-lightweight lazy-loaded bundle (~`24 kB` / `7.1 kB` gzip).
- Live search, sticky category pills, and instant dietary filters (`Veg`, `Non-Veg`, `Egg`, `Vegan`, `Other`).
- Allergen exclusion filters (e.g., Dairy, Nuts, Gluten).
- Multi-language switcher supporting **English (`en`)**, **Kannada (`kn`)**, and **Hindi (`hi`)** translations for categories & dishes.
- **Today's Specials** spotlight badge and dish labels (`Bestseller`, `New`, `Chef's Special`, `Spicy`).
- **Dish Variants / Sizes** (e.g., Half / Full, Regular / Large with separate prices).
- Restaurant contact actions: Call, WhatsApp, Directions / Maps, Instagram/Facebook/Website links, Opening Hours.
- Graceful unavailable states when a menu is Draft, Paused, Outside Schedule, Suspended, or QR is Revoked.

### B. Permanent QR Code Generator & Print Studio (`/app/menus/:menuId/qr`)
- Random non-guessable permanent public codes (`/qr/:publicCode`) that survive menu renames, dish edits, and pause/resume toggles.
- Instant **PNG download** + **3 ready-to-print PDF layouts** via `jsPDF`:
  1. **A5 Counter Stand**
  2. **A4 Folded Table Tent**
  3. **A4 4-Up Sticker Grid**
- Scan counter + Revoke / Restore controls per QR code.

### C. Fast Menu Builder & Bulk Onboarding (`/app/menus` & `/app/menus/:menuId`)
- **Multiple Menus per Business** (Breakfast, Lunch, Dinner, Drinks, Specials, etc.).
- **Independent Publish vs. Active Controls** (`Draft` / `Published` × `Active` / `Paused`).
- **Time-Based Serving Schedules** (days of week + start/end time in restaurant's timezone; manual pause always overrides).
- **JSON Bulk Menu Import** (`MenuJsonImportModal`):
  - Upload `.json` file **or** paste JSON directly (auto-strips markdown code fences from AI replies).
  - **Built-in "Copy AI Prompt"** — take a photo of a paper menu, send to ChatGPT/Gemini with the prompt, paste JSON back in!
  - **Download Sample JSON** template.
  - Forgiving `zod` validation with live preview (category/dish counts, warnings, auto-merged duplicate categories, field-level error list).
  - **Create New Draft Menu** from JSON, or import into existing menu with **Merge** (reuses matching categories) or **Replace All** mode.
  - Chunked Firestore `writeBatch` commits (`400` ops per batch, safely under Firestore's 500-op limit).
- **Export Menu as JSON** — portable format for editing prices in bulk or cloning across menus/branches (omits inline base64 blobs so files stay small).
- **Fast Manual Dish Photo Workflow**:
  - **One-tap photo upload** directly on each dish thumbnail row (no need to open the Edit Dish modal 50 times).
  - **"Missing photos (N)"** cross-category filter chip to finish uploading photos rapidly after importing.
  - Auto-compressed inline WebP/JPEG uploads (100% free Spark plan) or direct image URLs.
- **Drag-and-Drop Reordering** (`@dnd-kit`) for both categories and dishes.
- **Duplicate Menu & Duplicate Dish**, delete-category strategies (move dishes to another category or delete).

### D. Appearance & Branding (`/app/appearance`)
- **6 Built-in Themes:** `Classic`, `Minimal`, `Premium`, `Café`, `Dark`, `Traditional`.
- Custom primary color, background color, font pairing (`Modern`, `Classic`, `Playful`), card layout (`List` / `Grid`), and image aspect ratio (`Square` / `Landscape`).
- Live logo & cover image uploads + Restaurant Profile (`/app/restaurant`) with **multi-business switcher** support.

### E. Customer QR Table Ordering (`/app/orders`)
- Per-restaurant ON/OFF toggle (`qrOrderingEnabled`, OFF by default so view-only restaurants stay simple).
- Customers add dishes (with variants, quantities, and per-item notes), choose `Dine-In` (table number required) or `Takeaway`, and submit.
- **Payment Mode:** **Pay at Counter / Counter UPI** only (no Direct UPI gateway, no KYC, no online fees, no expiry timer).
- **Pending Approval Print Queue:** Customer orders arrive as `pending` / `unpaid` (enforced server-side by Firestore Security Rules) — owner/staff review, optionally mark **Paid / Unpaid**, reject, or click **Approve & Print** to send to thermal printer(s).
- **Staff / Counter Order Punching:** Full POS-style dish picker with search, cart, tax/GST %, discount, order notes, order history, status transitions (`pending` → `new` → `preparing` → `ready` → `completed` / `cancelled`), and 1-click reprints (**Owner**, **Kitchen KOT**, **Print All**).

### F. App-Wide QR Order Notification Sound
- Built on the **Web Audio API** (`src/lib/orderSound.ts`) — zero external MP3 dependencies, works offline/PWA.
- **Runs globally across all `/app/*` dashboard routes** (Overview, Menus, Analytics, Printers, Settings, Orders) via `OrderAlertContext` — single Firestore listener, never drops alerts when navigating tabs.
- **3 Selectable Alert Tones:**
  - **Restaurant Chime** (bright 3-note ascending chime)
  - **Service Bell** (classic double brass ding-ding)
  - **Kitchen Double Alert** (repeated pulse for noisy kitchens)
- Volume slider (`10%–100%`, default `80%`), persistent `localStorage` preferences, optional **Repeat every 15s until approved**, **Test Sound** button, automatic browser autoplay unlock on first gesture + **Enable Sound** banner if locked.
- Mobile vibration (`navigator.vibrate`), toast alert with **View Order** action, pulsing amber pending-order badge on the sidebar & mobile menu button, and quick mute/unmute toggle.

### G. Thermal Printing — Single Combo Printer & Multi-Printer KOT (`/app/printers`)
- **Paper Widths:** `80mm` (48 chars/line) and `58mm` (32 chars/line), with leading thermal head feed lines to prevent clipped first lines and clean table-label wrapping on 58mm rolls.
- **5 Printer Roles:**
  1. **`both` — Bill + KOT (1 Printer — Small Café / Hotel):** Prints the **Main Receipt Bill** followed by **Auto-Cut / tear separator** and **Kitchen KOT** in **one single print job** (no double pop-ups or double USB prompts; cash drawer kicks only once after the bill). Also supports targeted **Owner** (Bill only) and **Kitchen KOT** (KOT only) reprints!
  2. **`owner` — Owner / Cashier Receipt Only** (full bill, prices, GST, discount, total, `Counter / UPI` payment status, header/footer notes, optional cash drawer kick)
  3. **`kitchen` — Kitchen KOT Only** (big quantities, notes, item totals; prices hidden by default or toggleable)
  4. **`bar` — Bar / Beverage KOT** (category-routed beverage tickets)
  5. **`other` — Custom Station Printer**
- **Category Routing:** Leave blank for all items, or list categories (e.g., `Beverages, Juices`) — printers with zero matching items in an order are skipped automatically.
- **4 Connection Methods:**
  1. **Browser / System Print** (works everywhere — USB, Wi-Fi, AirPrint, Android system printers)
  2. **Direct USB (`WebUSB` raw ESC/POS)** (Chrome/Edge, dialog-free raw bytes)
  3. **Bluetooth (`Web Bluetooth` raw ESC/POS)** (Chrome/Edge Desktop/Android, chunked BLE writes)
  4. **LAN / Wi-Fi IP (`port 9100` via local HTTP Print Bridge)**
- **Live Ticket Preview Modal** (shows **both** slips stacked with `Auto-Cut / Tear Here` divider for combo `both` printers) + **Test Print** & **Test Print All**.

### H. Rich Analytics & Insights (`/app/analytics`)
- **Date Range Filter:** `Today` | `7 Days` | `14 Days` | `30 Days` | `All Time`.
- **8 KPI Cards:**
  - Total Orders (QR vs Staff/Counter + pending count)
  - Total Revenue (non-cancelled, Paid vs Unpaid)
  - Average Order Value (with total dish qty ordered)
  - QR View → Order Conversion Rate (with Peak Activity Hour)
  - Total Menu Entries (with total categories & live/total menus)
  - Menu Page Views (Today, QR vs Direct)
  - Active QR Codes (with lifetime QR scans logged)
  - Most Viewed Menu
- **Charts (`Recharts`):** Daily Orders / Revenue (toggleable) + Daily Menu Page Views.
- **Breakdowns:** Order Status counts, Order Source & Type (`Dine-In`, `Takeaway`, `Counter`), Payment Summary (`Paid` vs `Unpaid` counts & amounts), **Top Selling Dishes** (top 10 by qty & revenue), and **Views by Menu** with progress bars.
- Privacy-safe: zero raw IP addresses or personal customer identifiers stored.

### I. Role-Based Staff Portal (`/staff` & `/staff/orders`)
- Separate lightweight portal for restaurant staff invited by email from **Dashboard → Settings → Staff Members**.
- **3 Staff Roles (enforced server-side by Firestore Rules):**
  - `availability_manager` — fast toggles to pause menus & mark dishes Available / Sold Out (plus order access)
  - `menu_editor` — manage menu availability, dish prices, and sold-out status
  - `analytics_viewer` — read-only menu view counts
- Tamper-proof invite claiming via verified email; staff cannot delete the restaurant, change owner settings, or escalate their own role.

### J. Owner Identity, Security, Backup & Admin
- **Authentication:** Email/Password + **Google Sign-In** + unique **Registration Number** login (e.g., `MM-2026-AB12CD`).
- **Free Data Backup Export (JSON):** Complete offline snapshot of restaurant profile, menus, categories, dishes, QR codes, thermal printers, and staff list (`/app/settings`).
- **Superadmin Console (`/admin`):** Protected by Firebase custom claim (`superadmin == true`) to oversee platform health & abuse reports.
- **Installable PWA (`vite-plugin-pwa`):** Install directly on Android, iPhone, Windows, or Mac like a native app with smart caching (`sw.js` `no-cache` header, immutable hashed assets).
- **About & Creator Credit:** Integrated across Marketing Footer, Settings, Dashboard Sidebar, Public Menu Footer, and README.

---

## 5. Technical Architecture & Stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| **Frontend Framework** | React 18 + TypeScript 5.7 | Strictly typed modular SPA |
| **Build & Bundling** | Vite 6 + route-level `React.lazy` | Fast HMR, tiny customer menu bundle |
| **Styling & Icons** | Tailwind CSS 3 + `lucide-react` | Responsive mobile-first UI |
| **State & Data** | `@tanstack/react-query` + React Context | Caching, invalidation, global auth & order alerts |
| **Forms & Validation** | `react-hook-form` + `zod` | Type-safe forms & forgiving JSON menu import validation |
| **Drag & Drop** | `@dnd-kit/core` + `@dnd-kit/sortable` | Reorder categories & dishes |
| **Charts** | `recharts` | Daily orders, revenue, and views bar charts |
| **QR & PDFs** | `qrcode.react` + `jspdf` | Permanent QR rendering & A5/A4 print sheets |
| **Notifications & Audio** | `sonner` + Web Audio API | Toasts + custom synthesized chime/bell/urgent alerts |
| **Thermal Hardware** | Custom ESC/POS encoder + WebUSB + Web Bluetooth + HTTP Bridge | 58mm/80mm single & multi-printer support |
| **PWA** | `vite-plugin-pwa` (Workbox `generateSW`) | Installable web app & asset precaching |
| **Backend (Free Spark)** | Firebase Auth + Cloud Firestore + Firebase Hosting | Zero-cost serverless backend, real-time `onSnapshot` |
| **Testing & Quality** | Vitest + ESLint + `tsc --noEmit` | 7 test suites, 30 passing unit tests |

---

## 6. Application Route Map

| Area | Route | Component | Access |
| --- | --- | --- | --- |
| Marketing | `/`, `/features`, `/how-it-works`, `/pricing`, `/privacy`, `/terms` | `HomePage`, `FeaturesPage`, etc. | Public |
| Auth | `/login`, `/signup` | `LoginPage`, `SignupPage` | Public |
| Owner App | `/app` | `DashboardOverviewPage` | Auth required |
| Owner App | `/app/restaurant` | `RestaurantProfilePage` | Auth required |
| Owner App | `/app/menus` | `MenusListPage` | Auth required |
| Owner App | `/app/menus/:menuId` | `MenuEditorPage` | Auth required |
| Owner App | `/app/menus/:menuId/qr` | `MenuQrPage` | Auth required |
| Owner App | `/app/appearance` | `AppearancePage` | Auth required |
| Owner App | `/app/analytics` | `AnalyticsPage` | Auth required |
| Owner App | `/app/orders` | `OrdersPage` | Auth required |
| Owner App | `/app/printers` | `PrintersPage` | Auth required |
| Owner App | `/app/settings` | `SettingsPage` | Auth required |
| Staff Portal | `/staff` | `StaffPortalPage` | Staff / Owner |
| Staff Orders | `/staff/orders` | `OrdersPage` (standalone alert hook) | Auth required |
| Superadmin | `/admin` | `AdminDashboardPage` | `superadmin` claim |
| Public Menu | `/r/:restaurantSlug/:menuSlug` | `PublicMenuPage` | Public |
| QR Resolver | `/qr/:qrCodeId` | `QrResolverPage` | Public |

---

## 7. Cloud Firestore Database Collections

| Collection | Key Fields | Access Policy |
| --- | --- | --- |
| `users/{uid}` | `uid`, `email`, `displayName`, `registrationNumber`, `role` | Own read/safe update; no role escalation |
| `registration_numbers/{regNumber}` | `registrationNumber`, `email`, `ownerId` | Public `get` (MVP reg login); create once |
| `slugs/{slug}` | `slug`, `restaurantId`, `ownerId` | Public `get`; owner create/delete |
| `restaurants/{restaurantId}` | Profile, `appearance`, `qrOrderingEnabled`, `defaultTaxPercent`, `isSuspended` | Public read if not suspended; owner manage |
| `restaurant_members/{memberId}` | `restaurantId`, `userId`, `email`, `role`, `status` | Tamper-proof verified-email invite claiming |
| `menus/{menuId}` | `restaurantId`, `name`, `slug`, `isPublished`, `isActive`, `schedule` | Public read only if published + active |
| `categories/{categoryId}` | `menuId`, `restaurantId`, `name`, `sortOrder`, `isVisible`, `translations` | Inherits parent menu visibility |
| `menu_items/{itemId}` | `menuId`, `categoryId`, `price`, `foodType`, `variants`, `labels`, `allergens`, `translations`, `isSpecial`, `imageUrl` | Inherits parent menu visibility; `price >= 0` |
| `qr_codes/{publicCode}` | `publicCode`, `menuId`, `restaurantId`, `label`, `isRevoked`, `scanCount` | Public `get`; private `list` |
| `menu_views/{viewId}` | `restaurantId`, `menuId`, `qrCode`, `dateKey`, `createdAt` | Public create (strict keys); private read |
| `printers/{printerId}` | `role` (`both`/`owner`/`kitchen`/`bar`/`other`), `paperWidth` (`58`/`80`), `connectionType`, `categoryFilterNames`, `autoCut`, `openCashDrawer` | Owner manage; private read |
| `orders/{orderId}` | `orderNumber`, `source`, `orderType`, `items`, `total`, `status`, `paymentMethod` (`counter`), `paymentStatus`, `printedPrinters` | Public create only when `qrOrderingEnabled == true`, `source == 'customer_qr'`, `status == 'pending'`, `paymentStatus == 'unpaid'` |
| `abuse_reports/{reportId}` | `restaurantSlug`, `menuSlug`, `reason`, `status` | Public create; superadmin manage |

---

## 8. Competitive Positioning

| Feature | Printed Menu / PDF | Typical Paid QR SaaS | Food Aggregator Apps | **Maja Menu** |
| --- | --- | --- | --- | --- |
| Monthly Cost | Reprinting cost | ₹500–₹3,000+/mo | 18–30% commission | **Free (MIT / Spark)** |
| Ads on Customer Menu | None | Often upsells/watermark | Heavy competitor ads | **Zero Ads** |
| Permanent QR Codes | No (reprint PDFs) | Yes | N/A | **Yes** |
| 1-Printer Bill + KOT | No | Paid add-on | Extra hardware | **Built-In (58mm/80mm)** |
| Multi-Printer KOT Routing | No | Paid tier | No | **Built-In** |
| Order Sound Alerts | No | App-only | Tablet required | **Built-In (Web Audio)** |
| AI Photo → JSON Import | No | Rare / paid | Slow onboarding | **Built-In Prompt + Import** |
| Multi-Language (EN/KN/HI) | Separate prints | Paid tier | Limited | **Built-In** |
| Data Ownership | N/A | Locked in vendor | Locked in platform | **Full JSON Export** |

---

## 9. Marketing & Go-To-Market Playbook

### A. Ready-to-Use Pitch Lines
- **5-second hook:** *"Stop reprinting menus. Scan once, update forever — free."*
- **For cafés & small hotels:** *"Turn your phone and one ₹2,500 thermal printer into a complete QR menu, table ordering, Bill + KOT, and sales analytics system — ₹0/month."*
- **For developers / open-source:** *"Maja Menu is an MIT-licensed React + Firebase QR menu & thermal KOT platform that runs 100% free on Firebase Spark."*

### B. WhatsApp / DM Outreach Template (Local Restaurants & Cafés)
> Hi [Owner Name]! 👋  
> I built **Maja Menu** (https://majamenu.web.app) — a **free QR digital menu & ordering app** specially made for small cafés, bakeries & hotels.
>
> ✅ Customers scan a QR code to view your live menu (no ads, no app install)  
> ✅ Change prices or mark dishes "Sold Out" anytime — never reprint QR codes  
> ✅ Optional table ordering with **sound alerts** & **Pay at Counter / Counter UPI**  
> ✅ Works with **1 thermal printer (Bill + KOT together)** or multiple kitchen printers  
> ✅ Free live sales & top-dish analytics
>
> I can set up your entire menu in **15 minutes** from just a photo of your current printed menu — free to try! Would you like a quick live demo for [Cafe/Hotel Name]?  
> — Karthik Sulakhe (`projects.karthiksulakhe@gmail.com`)

### C. Short Video / Instagram Reel / YouTube Shorts Script (45 sec)
1. **0–5s (Hook):** Show a crossed-out paper menu price. *"Still reprinting menus every time prices change?"*
2. **5–15s (Scan Demo):** Scan a QR stand on a table → show fast, gorgeous live menu, toggle Veg filter & switch English ↔ Kannada.
3. **15–25s (AI Import Wow):** Snap a photo of a paper menu → paste prompt in ChatGPT/Gemini → drop JSON into Maja Menu → 40 dishes appear instantly!
4. **25–35s (Order + Sound + Printer):** Place a table order → loud **Restaurant Chime** rings on the dashboard → **Approve & Print** → 80mm thermal slip cuts out Bill + KOT together!
5. **35–45s (CTA):** *"Zero monthly fees. Try it free at majamenu.web.app — link in bio!"*

### D. Fast 15-Minute Client Onboarding Checklist
1. Take clear photos of the client's existing printed menu.
2. Create account & restaurant profile at https://majamenu.web.app/signup (add logo, phone, WhatsApp, opening hours, GST %, toggle QR Ordering ON if desired).
3. Run **Menus → Import JSON → Copy AI Prompt**, generate JSON from the menu photo, import in seconds.
4. Click **Missing photos** chip and tap thumbnails to add photos for top dishes.
5. **Publish & Activate** the menu, download **A5 stand / A4 table tent PDF** from **QR Code**.
6. Configure **Thermal Printers → + 1 Printer (Bill + KOT)** (or separate Owner / Kitchen / Bar printers) and click **Test Print**.
7. Open **Orders & KOT → Sound → Test Sound** to pick tone/volume and unlock browser audio.
8. Invite staff emails at **Settings → Staff Members** if they need mobile Sold-Out switches on `/staff`.

### E. High-Leverage Growth Channels
- **Hyperlocal walk-ins & café clusters:** Demo live on your phone + a portable 58mm Bluetooth printer — seeing a real receipt + KOT pop out closes clients immediately.
- **Google Maps / Instagram / WhatsApp Business:** Target cafés with outdated PDF menus in Google Drive links.
- **Local POS / Thermal Printer Resellers:** Partner with hardware sellers who sell ₹2,000–₹6,000 58mm/80mm printers — they bundle Maja Menu as free software to sell more printers!
- **Open-Source Launch Posts:** Share on GitHub, Reddit (`r/selfhosted`, `r/reactjs`, `r/webdev`, `r/india`), Hacker News (`Show HN`), LinkedIn, and Product Hunt.

### F. Ethical Future Monetization Ideas *(keeping core QR menus free forever)*
- **Paid Done-For-You Setup Service:** Charge a small one-time fee (e.g., ₹999–₹2,999) for photography, menu entry, custom QR tent design, and on-site thermal printer setup.
- **Custom Domain & White-Label Hosting:** e.g., `menu.theirrestaurant.com` with custom branding.
- **Managed Multi-Branch / Cloud Print Agent:** One-click background silent printing service for busy multi-kitchen chains.
- **Optional Paid Add-Ons:** Automated WhatsApp order updates, SMS receipts, loyalty stamps, table reservation calendar, or online payment gateway integration (for clients who specifically want Razorpay/Cashfree later).

---

## 10. Developer Quick Start & Quality Status

```bash
git clone https://github.com/karthiksg-web/majamenu.git
cd majamenu
npm install
cp .env.example .env   # add your Firebase Web App credentials
npm run dev            # local dev server
```

### Verification Commands
```bash
npm run typecheck      # tsc --noEmit (0 errors)
npm test               # vitest run (7 test files, 30 tests passing)
npm run lint           # eslint . (0 errors)
npm run build          # tsc -b && vite build + PWA precache
```

### Deploy Commands
```bash
firebase deploy --only hosting
firebase deploy --only firestore:rules,firestore:indexes,storage:rules
```

### Current Verification Snapshot
- **Unit Test Suites (`30/30` passing):** `analytics.test.ts`, `escpos.test.ts`, `i18n.test.ts`, `menuImport.test.ts`, `orderSound.test.ts`, `upi.test.ts`, `visibility.test.ts`.
- **Production Build:** Passing cleanly with route-level code splitting and Workbox PWA service worker.
- **Live URL:** https://majamenu.web.app (deployed on Firebase Hosting `majamenu-6`).

### Optional Production Hardening (Later, if scaling large)
- Enable **Firebase App Check (reCAPTCHA v3)** (free on Spark).
- Verify `majamenu.web.app` is listed in **Firebase Auth → Authorized domains**.
- Replace client `registration_numbers` lookup with the included Cloud Function example (`functions/resolveRegNumber.example.js`) if upgrading to Blaze plan.
- Customize `/privacy` and `/terms` legal copy before large public ad campaigns.

---

## 11. Related Docs in This Repo

- [README.md](README.md) — quick overview & developer setup
- [DEVELOPMENT_STAGES.md](DEVELOPMENT_STAGES.md) — stage-by-stage build tracker
- [docs/DATABASE.md](docs/DATABASE.md) — Firestore schema notes
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) — Firebase deployment steps
- [docs/SECURITY.md](docs/SECURITY.md) — Firestore/Storage security & hardening
- [docs/LAUNCH_CHECKLIST.md](docs/LAUNCH_CHECKLIST.md) — acceptance criteria & manual launch checks
- [CONTRIBUTING.md](CONTRIBUTING.md) — contributor guidelines
- [LICENSE](LICENSE) — MIT License

---

**Built by Karthik Sulakhe**  
Want to contribute, collaborate, request setup help, or send love?  
📧 **[projects.karthiksulakhe@gmail.com](mailto:projects.karthiksulakhe@gmail.com)**
