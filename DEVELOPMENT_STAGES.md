# MenuMedia — Development Stages & Action Tracker

> **Purpose:** Single master checklist saved in the repo so you can focus on your other work.
> Whenever you have time, just say **"complete Stage X"** (or **"complete the next stage"**). I will finish that part, verify it, update this file, and report back.

**Last updated:** 2026-12-28
**Current git branch:** `main` (local commits: `33c97aa`, `13aa474`, `8615e56`, `ded2d19`, `1d1f8be`, `ded8620`, `60dae51`, `d61b365`, `8fd3af1`, `9ca1037` + Stage 7 — not yet pushed to GitHub)
**Firebase project:** `menumedia-6` (`https://menumedia.web.app/` LIVE — Firestore rules, indexes & Hosting deployed!)
**Image storage mode:** `inline` (100% free Spark plan — no credit card / no Blaze upgrade needed)
**Overall status:** **ALL Stages 0–7 COMPLETE!** Live at https://menumedia.web.app/ (only your manual items `A1`, `A3`, `A5` remain whenever free)

---

## Quick Legend

- `[x]` Done & verified
- `[~]` In progress
- `[ ]` Pending
- `[!]` Blocked / needs your input or account action

---

## Part A — Things Only YOU Need To Do (Quick Checklist)

Keep these short actions for whenever you're free. I cannot do them without your direct login/hardware:

- [ ] **A1. Push local commits to GitHub**
  - Why it paused: Windows Credential Manager is currently signed in as `musharrafahmed408`, while the repo belongs to `karthiksg-web` (returned HTTP `403`).
  - Steps:
    1. Open **Windows Credential Manager → Windows Credentials** and remove/switch the `git:https://github.com` entry to **`karthiksg-web`**.
    2. Run inside `F:\MenuMedia`:
       ```powershell
       git push -u origin main
       ```
    3. On GitHub (`https://github.com/karthiksg-web/menumedia`), invite your developers under **Settings → Collaborators** and optionally protect `main` using the included **CI** workflow.

- [x] **A2. Decide & confirm Firebase project setup**
  - Connected to **`menumedia-6`** (`menumedia-6.firebaseapp.com`). `.env` (gitignored) and `.firebaserc` created.
  - **Firestore rules & indexes deployed** successfully (`Job 1798453640538`).
  - **Free image storage active** (no Blaze upgrade required!): auto-compresses images to lightweight WebP/JPEG data URLs by default, supports direct `https://...` URLs, and supports optional **Cloudinary Free CDN** (`25 GB/mo`, no card) via `.env`.
  - **Auth:** Email/Password + **Google Sign-In** (auto-issues unique Registration Number on first login!).
  - *(Reminder for launch)* Verify `localhost` and your final production domain appear in **Firebase Console → Authentication → Settings → Authorized domains** for Google Sign-In.

- [ ] **A3. Run quick browser smoke test (whenever free)**
  - Run `npm run dev`, open the app, sign in with **Google** or **Email**, create a restaurant + 2 menus, publish & activate 1 menu, generate its QR, edit a dish price, deactivate, and reactivate.

- [x] **A4. Set production domain before printing QR stickers**
  - Live at **`https://menumedia.web.app/`** (`firebase.json` configured with `"site": "menumedia"`, `.env` updated with `VITE_PUBLIC_APP_URL=https://menumedia.web.app`, deployed via Job `1798454696545` — `success`, `100%`).
  - *(Reminder)* Make sure `menumedia.web.app` is listed in **Firebase Console → Authentication → Settings → Authorized domains** for Google Sign-In.

- [ ] **A5. Real-device & hardware verification (before public launch)**
  - Scan a generated QR code from **Android and iPhone** camera apps.
  - Test print from your actual **Owner Receipt thermal printer** and **Kitchen KOT thermal printer** (`58mm` / `80mm`).
  - Review and customize legal text in `/privacy` and `/terms`.

---

## Part B — Completed Foundation (Already Done)

### Stage 0 — MVP Platform, Multi-Platform Architecture & Thermal Printers
- **Status:** `[x]` Completed & verified (`33c97aa`, `13aa474`)
- [x] Vite + React 18 + TypeScript + Tailwind CSS + installable PWA (`manifest`, icons, service worker)
- [x] Marketing platform (`/`, `/features`, `/how-it-works`, `/pricing`, `/privacy`, `/terms`)
- [x] Auth with unique **Registration Number** issuance + Registration ID / Email login (`/login`, `/signup`)
- [x] Restaurant Owner Dashboard PWA (`/app/*`): profile, multiple menus, independent Draft/Published/Active/Inactive/Schedule states, drag-and-drop category reorder, dish CRUD, permanent QR generator (PNG + A5 PDF), 6 themes, basic analytics, staff invite prep
- [x] Staff Sub-Platform shell (`/staff`) and Superadmin Console (`/admin`)
- [x] Public Customer Menu (`/r/:restaurantSlug/:menuSlug`) and Permanent QR Resolver (`/qr/:qrCodeId`)
- [x] Multi-Thermal-Printer feature (`/app/printers`): Owner Receipt & Kitchen/Bar KOT roles, `58mm`/`80mm`, Browser Print / WebUSB / Web Bluetooth / LAN Bridge, category routing, live ticket preview, ESC/POS byte builder
- [x] Firebase Security Rules (`firestore.rules`, `storage.rules`), indexes (`firestore.indexes.json`), MIT `LICENSE`, `CONTRIBUTING.md`, `docs/*`, GitHub CI workflow

---

## Part C — Divided Development Stages (Pick Any Stage Next)

### Stage 1 — Performance Optimization, Error Resilience & Automated Tests
- **Status:** `[x]` Completed & verified (`8615e56`, 2026-12-28)
- **Needs your input?** No
- **Tasks:**
  - [x] Route-level lazy loading (`React.lazy` + `Suspense`) so public QR menus never download dashboard/chart/PDF code (`PublicMenuPage` = 12.41 kB / 3.99 kB gzip, `QrResolverPage` = 2.77 kB / 1.24 kB gzip)
  - [x] Vite `manualChunks` configuration splitting `react`, `firebase`, `charts`, `pdf`, and `dnd` vendor bundles — zero chunk-size warnings
  - [x] Reusable React `ErrorBoundary` wrapping the app for graceful runtime recovery
  - [x] Automated unit tests (Vitest) — **14/14 passed**:
    - `src/lib/__tests__/visibility.test.ts` (9 tests: suspended, draft, manual inactive overriding schedule, timezone `Asia/Kolkata`, overnight window, next availability, summary formatting)
    - `src/lib/__tests__/escpos.test.ts` (5 tests: `58mm`/`80mm` width, Owner Receipt prices/GST/total, Kitchen KOT hiding prices, Bar category routing, raw ESC/POS bytes & `Rs.` ASCII fallback)
  - [x] Added `npm test` script and wired it into `.github/workflows/ci.yml`
  - [x] Verified `npm test` (14 passed), `npm run lint` (0 errors/warnings), `npm run typecheck` (0 errors), `npm run build` (4.50s, 0 warnings)

---

### Stage 2 — Live Firebase Backend Connection & Rules Deployment
- **Status:** `[x]` Completed & verified (`ded2d19`, 2026-12-28)
- **Needs your input?** No (done — browser smoke test listed under Action A3)
- **Tasks:**
  - [x] Connected Firebase project **`menumedia-6`** (`.env` gitignored + `.firebaserc`)
  - [x] Added **Google Sign-In** (`signInWithGoogle`) alongside Email/Password & Registration ID (auto-provisions `users/{uid}` + unique `MM-YYYY-XXXXXX` Registration Number on first login)
  - [x] Configured **100% Free Spark-compatible image storage** in `src/services/storageService.ts` (zero Blaze upgrade required!):
    - Default `inline` mode: client-side Canvas resize + WebP/JPEG compression (`<= 140 KB` dishes, `<= 220 KB` brand assets)
    - Optional `cloudinary` mode (free 25 GB CDN, no credit card) via `VITE_CLOUDINARY_CLOUD_NAME` & `VITE_CLOUDINARY_UPLOAD_PRESET`
    - Optional direct `https://...` image URL inputs on Restaurant Profile & Dish Editor
  - [x] Deployed `firestore.rules` and `firestore.indexes.json` to **`menumedia-6`** (Job `1798453640538`, 100% success)
  - [x] Verified `npm test` (14/14 passed), `npm run lint` (0 errors/warnings), `npm run typecheck` (0 errors), `npm run build` (`4.28s`, 0 warnings)
  - [ ] *(Tracked under Action A3)* Run end-to-end browser smoke test: Register / Google Sign-In → Create restaurant → 2 menus → Publish/Activate 1 → QR → Price change → Deactivate → Reactivate

---

### Stage 3 — Dashboard UX Polish & Missing Spec Interactions
- **Status:** `[x]` Completed & verified (`ded8620`, 2026-12-28)
- **Needs your input?** No
- **Tasks:**
  - [x] Added **drag-and-drop dish reordering** inside categories (`SortableDishRow` in `MenuEditorPage.tsx` + `reorderMenuItems` batch update in `menuService.ts`)
  - [x] Added **unsaved changes guard** (`useUnsavedChanges.ts`) wired into `RestaurantProfilePage.tsx` and `AppearancePage.tsx` with `beforeunload` warning, live `Unsaved changes` badge, and Discard button
  - [x] Added **menu duplication** action on `MenusListPage.tsx` (`duplicateMenu` in `menuService.ts` — copies menu, categories, and dishes with remapped IDs into a new Draft menu)
  - [x] Added **QR PDF print layout selector** on `MenuQrPage.tsx`: **A5 Counter Stand (1-up)**, **A4 Folded Table Tent (2-panel with fold guide)**, and **A4 Sticker Sheet (2×2 / 4-up)**
  - [x] Accessibility polish: `aria-pressed` on theme cards, `role="status"` + `aria-live="polite"` on unsaved badges, `aria-label` on veg/non-veg indicators & drag handles, keyboard focus rings
  - [x] Verified `npm test` (14/14 passed), `npm run lint` (0 errors/warnings), `npm run typecheck` (0 errors), `npm run build` (`4.36s`, 0 warnings)

---

### Stage 4 — Staff Sub-Platform (`/staff`) Live Role-Based Workspace
- **Status:** `[x]` Completed & verified (`60dae51`, 2026-12-28)
- **Needs your input?** No
- **Tasks:**
  - [x] Tamper-proof invite claiming in `firestore.rules` + `restaurantService.ts` (`fetchMyStaffMemberships`, `acceptStaffInvite` creating `{restaurantId}_{uid}` without allowing role escalation, `updateStaffMemberRole`, `revokeStaffMember`)
  - [x] Updated `SettingsPage.tsx` with live role dropdown & remove/revoke controls for invited/active staff
  - [x] Built live **Availability Manager** workspace on `/staff` (fast mobile toggles for menu `isActive` & dish Available/Sold Out)
  - [x] Built **Menu Editor** inline price editing inside `/staff` (scoped strictly to assigned restaurant menus, zero delete restaurant / settings access)
  - [x] Built **Analytics Viewer** read-only menu page views summary inside `/staff`
  - [x] Deployed updated `firestore.rules` to **`menumedia-6`** (Job `1798454587200`)
  - [x] Verified `npm test` (14/14 passed), `npm run lint` (0 errors/warnings), `npm run typecheck` (0 errors), `npm run build` (`4.65s`, 0 warnings)

---

### Stage 5 — Order Taking & Multi-Printer Auto-Routing (Owner + Kitchen KOT)
- **Status:** `[x]` Completed & verified (`8fd3af1`, 2026-12-28)
- **Needs your input?** No (Counter / Staff order entry implemented; public QR menus stay simple & ad-free)
- **Tasks:**
  - [x] Added `OrderRecord` / `OrderStatus` types, `orders` Firestore rules (`canManageAvailability`), and composite index (`restaurantId ASC, createdAt DESC`)
  - [x] Built `src/services/orderService.ts` (`generateOrderNumber`, `calculateOrderTotals`, `createOrder`, `fetchRestaurantOrders`, `updateOrderStatus`, `recordOrderPrintedPrinters`)
  - [x] Added `dispatchOrderToPrinters()` in `src/lib/thermalPrint.ts` routing Owner Receipt & Kitchen/Bar KOT tickets automatically across all enabled printers (skipping printers whose category filter matches zero items)
  - [x] Built `/app/orders` (and `/staff/orders`) in `src/pages/dashboard/OrdersPage.tsx`: live dish picker, quantities, kitchen notes, Dine-In/Takeaway/Counter, GST/discount totals, **Place Order & Print Tickets**, Order History status dropdown, and 1-click **Owner / Kitchen KOT / Print All** reprints
  - [x] Added unit test verifying Bar printer category-skip behavior (`npm test`: **15/15 passed**)
  - [x] Deployed updated `firestore.rules` + `orders` index (`Job 1798454872207` — `success`, `100%`) and live Hosting deploy to https://menumedia.web.app/
  - [x] Verified `npm test` (15/15), `npm run lint` (0 errors/warnings), `npm run typecheck` (0 errors), `npm run build` (`6.33s`, 0 warnings)

---

### Stage 6 — Multi-Language Menus, Item Variants & Today's Specials
- **Status:** `[x]` Completed & verified (`9ca1037`, 2026-12-28)
- **Needs your input?** No (English, Kannada `ಕನ್ನಡ`, Hindi `हिन्दी` built in; Tamil & Telugu types ready)
- **Tasks:**
  - [x] Added inline `translations?: Record<string, LocalizedText>`, `variants?: DishVariant[]`, and `isSpecial?: boolean` to domain types & `menuService.ts`
  - [x] Added `src/lib/i18n.ts` (`LANGUAGE_OPTIONS`, `COMMON_ALLERGENS`, `getLocalizedField`, `getAvailableLanguages`) + unit tests (`src/lib/__tests__/i18n.test.ts`)
  - [x] Added **Allergen chips**, **Portion Variants builder** (Half/Full, S/M/L), **Kannada & Hindi translations**, and **Pin as Today's Special** toggle in `MenuEditorPage.tsx`
  - [x] Added auto-shown **Language Switcher pill bar**, pinned **Today's Specials** section, **No-{Allergen} exclusion chips**, and variant pricing display on `PublicMenuPage.tsx`
  - [x] Verified `npm test` (17/17 passed), `npm run lint` (0 errors/warnings), `npm run typecheck` (0 errors), `npm run build` (`7.07s`, 0 warnings)
  - [x] Redeployed live Hosting to https://menumedia.web.app/

---

### Stage 7 — Production Launch, Security Hardening & Deployment
- **Status:** `[x]` Completed & verified (2026-12-28)
- **Needs your input?** Only manual checks left (`A1` push to GitHub, `A3` live smoke test, `A5` real QR & thermal printer test)
- **Tasks:**
  - [x] Added **free offline owner JSON backup export** in `SettingsPage.tsx` (zero Blaze cost)
  - [x] Added optional future Blaze Cloud Function reference (`functions/resolveRegNumber.example.js`) for rate-limited registration-ID lookup
  - [x] Updated `docs/SECURITY.md` and `docs/DEPLOYMENT.md` with Spark-safe hardening (free reCAPTCHA v3 App Check, Authorized Domains, JSON backups, live URL reference)
  - [x] Created `docs/LAUNCH_CHECKLIST.md` mapping every **Section 16 Acceptance Criterion** to verified code, rules, tests, and live deployment
  - [x] Deployed production build with `VITE_PUBLIC_APP_URL=https://menumedia.web.app` to **https://menumedia.web.app/**
  - [x] Verified `npm test` (17/17 passed), `npm run lint` (0 errors/warnings), `npm run typecheck` (0 errors), `npm run build` (`4.45s`, 0 warnings)
  - [ ] *(Owner manual checks when free)* Complete `A1` (`git push`), `A3` (live smoke test), and `A5` (real phone QR scan & physical thermal printers)

---

## Part D — Progress & Report Log

| Date | Stage | Status | Commit / Job | Summary |
| --- | --- | --- | --- | --- |
| 2026-12-25 | Stage 0a | Done | `33c97aa` | Initial MenuMedia PWA, Firebase rules, auth (Reg ID + Email), Owner/Staff/Admin/Public routes, docs, GitHub repo created |
| 2026-12-26 | Stage 0b | Done | `13aa474` | Added multi-thermal-printer support (Owner Receipt & Kitchen KOT, ESC/POS, Browser/WebUSB/BLE/LAN Bridge) |
| 2026-12-28 | Stage 1 | Done | `8615e56` | Created tracker, lazy routes + `manualChunks` (zero warnings, `PublicMenuPage` 3.99 kB gzip), `ErrorBoundary`, Vitest (14/14 passed), CI test step |
| 2026-12-28 | Stage 2 | Done | `ded2d19` / Job `1798453640538` | Connected Firebase `menumedia-6`, added Google Sign-In, switched to 100% free Spark image storage + URL paste + optional Cloudinary, deployed Firestore rules & indexes |
| 2026-12-28 | Tracker | Done | `1d1f8be` | Synced `DEVELOPMENT_STAGES.md` with commits, `menumedia-6`, `A1`–`A5`, and Quick Reference |
| 2026-12-28 | Stage 3 | Done | `ded8620` | Added dish drag-and-drop reordering, unsaved-changes guard, menu duplication, QR A5/table-tent/4-up sticker PDFs, and accessibility polish |
| 2026-12-28 | Stage 4 | Done | Job `1798454587200` | Built live role-based `/staff` workspace (invite claiming, Availability Manager, Menu Editor inline prices, Analytics Viewer), Settings role/revoke controls, deployed Firestore rules |
| 2026-12-28 | Hosting | Done | `d61b365` / Job `1798454696545` | Configured `firebase.json` site `menumedia`, baked `VITE_PUBLIC_APP_URL=https://menumedia.web.app`, deployed live to **https://menumedia.web.app/** |
| 2026-12-28 | Stage 5 | Done | `8fd3af1` / Jobs `1798454872207`, `1798454928930` | Built `/app/orders` & `/staff/orders` Counter/Staff Order & KOT Auto-Print routing to Owner Receipt & Kitchen/Bar printers, Order History/Reprint, deployed rules, index & Hosting |
| 2026-12-28 | Stage 6 | Done | `9ca1037` / Job `1798455093652` | Added multi-language switching (EN/KN/HI), structured dish variants, allergen exclusion filters, Today's Specials section, and i18n unit tests (17/17 passed) |
| 2026-12-28 | Stage 7 | Done | `e434acd` / Job `1798455195332` | Added free owner JSON backup export, `functions/resolveRegNumber.example.js`, `docs/LAUNCH_CHECKLIST.md`, Spark-safe hardening docs, and final live deploy to **https://menumedia.web.app/** |
| 2026-12-28 | Live Fixes | Done | `caa30b6`, `c3c131e`, `714c537`, `dcf4529` | Enabled Firestore `ignoreUndefinedProperties`, scoped `categories`/`menu_items`/`qr_codes` by `restaurantId`, switched public lookups to direct `slugs` + `menuId`, fixed thermal printer top margin & 58mm table truncation |
| 2026-12-28 | QR Ordering | Done | Job `1798461942428` | Added per-restaurant Customer QR Ordering toggle, Pay at Counter + Direct UPI (0% fee, deep link + QR), Pending Approval real-time queue with chime & Approve & Print, and Mark Paid/Unpaid controls (20/20 tests) |

---

## Part E — Quick Reference (Commands & Links)

- **Live App:** https://menumedia.web.app/
- **GitHub Repo:** https://github.com/karthiksg-web/menumedia
- **Firebase Console:** https://console.firebase.google.com/project/menumedia-6
- **Start local app:** `npm run dev`
- **Run tests:** `npm test`
- **Lint + Typecheck + Build:** `npm run lint; npm run typecheck; npm run build`
- **Push to GitHub (after switching Windows Credential Manager to `karthiksg-web`):** `git push -u origin main`
- **Optional Cloudinary free CDN setup (25 GB/mo, no card):** create a free account → create an **unsigned upload preset** → set `VITE_IMAGE_STORAGE_PROVIDER=cloudinary`, `VITE_CLOUDINARY_CLOUD_NAME`, and `VITE_CLOUDINARY_UPLOAD_PRESET` in `.env`
