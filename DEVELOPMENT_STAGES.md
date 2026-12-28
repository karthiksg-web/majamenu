# MenuMedia — Development Stages & Action Tracker

> **Purpose:** Single master checklist saved in the repo so you can focus on your other work.
> Whenever you have time, just say **"complete Stage X"** (or **"complete the next stage"**). I will finish that part, verify it, update this file, and report back.

**Last updated:** 2026-12-28
**Current git branch:** `main` (local commits: `33c97aa`, `13aa474` — not yet pushed to GitHub)
**Overall status:** Stage 0 + Stage 1 + Stage 2 complete (live Firebase `menumedia-6` connected!) · Ready for Stage 3 next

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

- [ ] **A3. Set production domain before printing QR stickers**
  - Add `VITE_PUBLIC_APP_URL=https://your-real-domain.com` in your production hosting env before generating customer-facing printed QR codes.

- [ ] **A4. Real-device & hardware verification (before public launch)**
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
- **Status:** `[x]` Completed & verified (2026-12-28)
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
- **Status:** `[x]` Completed & verified (2026-12-28)
- **Needs your input?** No (done — ready to smoke-test in browser!)
- **Tasks:**
  - [x] Connected Firebase project **`menumedia-6`** (`.env` gitignored + `.firebaserc`)
  - [x] Added **Google Sign-In** (`signInWithGoogle`) alongside Email/Password & Registration ID (auto-provisions `users/{uid}` + unique `MM-YYYY-XXXXXX` Registration Number on first login)
  - [x] Configured **100% Free Spark-compatible image storage** in `src/services/storageService.ts` (zero Blaze upgrade required!):
    - Default `inline` mode: client-side Canvas resize + WebP/JPEG compression (`<= 140 KB` dishes, `<= 220 KB` brand assets)
    - Optional `cloudinary` mode (free 25 GB CDN, no credit card) via `VITE_CLOUDINARY_CLOUD_NAME` & `VITE_CLOUDINARY_UPLOAD_PRESET`
    - Optional direct `https://...` image URL inputs on Restaurant Profile & Dish Editor
  - [x] Deployed `firestore.rules` and `firestore.indexes.json` to **`menumedia-6`** (Job `1798453640538`, 100% success)
  - [x] Verified `npm test` (14/14 passed), `npm run lint` (0 errors/warnings), `npm run typecheck` (0 errors), `npm run build`
  - [ ] *(User check when free)* Run end-to-end browser smoke test: Register / Google Sign-In → Create restaurant → 2 menus → Publish/Activate 1 → QR → Price change → Deactivate → Reactivate

---

### Stage 3 — Dashboard UX Polish & Missing Spec Interactions
- **Status:** `[ ]` Pending
- **Needs your input?** No
- **Tasks:**
  - [ ] Add **drag-and-drop dish reordering** inside categories (`MenuEditorPage.tsx`, matching category reordering)
  - [ ] Add **unsaved changes confirmation** dialog when leaving edited profile/menu/appearance forms
  - [ ] Add **menu duplication** action on `MenusListPage.tsx` (copies categories & items into a new Draft menu)
  - [ ] Add **QR print preview & table-tent layout selector** (multiple QR sizes / 2-up print PDF option)
  - [ ] Add **accessibility sweep** (ARIA labels, keyboard focus rings, status text independent of color)

---

### Stage 4 — Staff Sub-Platform (`/staff`) Live Role-Based Workspace
- **Status:** `[ ]` Pending
- **Needs your input?** No (uses existing `restaurant_members` schema & rules)
- **Tasks:**
  - [ ] Complete staff sign-in & invite linking flow (matching invited email to Auth UID)
  - [ ] Build **Availability Manager** view (fast mobile toggles for sold-out dishes & menu Active switches)
  - [ ] Build **Menu Editor** view (scoped strictly to assigned restaurant menus, no delete restaurant / settings access)
  - [ ] Build **Analytics Viewer** read-only view
  - [ ] Verify staff permission enforcement against `firestore.rules`

---

### Stage 5 — Order Taking & Multi-Printer Auto-Routing (Owner + Kitchen KOT)
- **Status:** `[ ]` Pending
- **Needs your input?** Confirm if you want counter/staff order entry first or customer QR ordering too
- **Tasks:**
  - [ ] Add `orders` collection schema & Firestore security rules
  - [ ] Build lightweight **Order / Counter Ticket screen** (`/app/orders` & `/staff/orders`) reading directly from live menu items
  - [ ] Auto-dispatch ticket on order submit to:
    - Enabled **Owner Receipt** printer(s) (with prices, GST, total)
    - Enabled **Kitchen / Bar KOT** printer(s) (filtered by `categoryFilterNames`, hiding prices by default)
  - [ ] Add Print History / Reprint button per order

---

### Stage 6 — Multi-Language Menus & Item Variants
- **Status:** `[ ]` Pending
- **Needs your input?** Confirm priority languages (spec suggests Kannada, English, Hindi + more)
- **Tasks:**
  - [ ] Add `menu_translations` collection & language switcher on `PublicMenuPage.tsx`
  - [ ] Add structured dish variants (e.g., Half / Full, Small / Medium / Large) & add-ons
  - [ ] Add allergy / dietary filter chips on the public customer menu
  - [ ] Add "Today's Specials" pinned section

---

### Stage 7 — Production Launch, Security Hardening & Deployment
- **Status:** `[ ]` Pending
- **Needs your input?** Yes — final domain name, Hosting choice (Firebase Hosting vs Cloudflare Pages), legal text review
- **Tasks:**
  - [ ] Replace client-side `registration_numbers` lookup with a rate-limited Firebase Callable Function
  - [ ] Enable Firebase App Check and configure Firestore backup schedule
  - [ ] Deploy production build with `VITE_PUBLIC_APP_URL` set to the real domain
  - [ ] Complete real-device checklist (Action A4) and sign off against Section 16 Acceptance Criteria in `docs/PRODUCT_SPEC.md`

---

## Part D — Progress & Report Log

| Date | Stage | Status | Summary |
| --- | --- | --- | --- |
| 2026-12-25 | Stage 0a | Done | Initial MenuMedia PWA, Firebase rules, auth (Reg ID + Email), Owner/Staff/Admin/Public routes, docs, GitHub repo created (`33c97aa`) |
| 2026-12-26 | Stage 0b | Done | Added multi-thermal-printer support (Owner Receipt & Kitchen KOT, ESC/POS, Browser/WebUSB/BLE/LAN Bridge) (`13aa474`) |
| 2026-12-28 | Tracker | Done | Created `DEVELOPMENT_STAGES.md` master checklist and divided remaining work into Stages 1–7 |
| 2026-12-28 | Stage 1 | Done | Lazy routes + `manualChunks` (zero warnings, `PublicMenuPage` 3.99 kB gzip), `ErrorBoundary`, Vitest (14/14 passed), CI test step |
| 2026-12-28 | Stage 2 | Done | Connected Firebase `menumedia-6`, added Google Sign-In, switched to 100% free Spark image storage + URL paste + optional Cloudinary, deployed Firestore rules & indexes |
