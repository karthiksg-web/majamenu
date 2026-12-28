# MenuMedia — Launch Checklist & Section 16 Acceptance Sign-Off

**Live Production URL:** https://menumedia.web.app/
**Firebase Project:** `menumedia-6` (Spark free plan)
**Last Verified:** 2026-12-28

## Automated Verification Status

| Check | Result |
| --- | --- |
| `npm test` (Vitest) | **17/17 passed** (`visibility.test.ts`, `escpos.test.ts`, `i18n.test.ts`) |
| `npm run lint` (ESLint) | **0 errors, 0 warnings** |
| `npm run typecheck` (`tsc --noEmit`) | **0 errors** |
| `npm run build` (Vite + PWA) | **0 warnings**, 73 precached PWA entries, `PublicMenuPage` 4.70 kB gzip |
| Firestore Rules & Indexes (`menumedia-6`) | **Deployed** (Jobs `1798453640538`, `1798454587200`, `1798454872207`) |
| Firebase Hosting (`menumedia`) | **Live** at https://menumedia.web.app/ |

## Spec Section 16 Acceptance Criteria

### Account & Ownership
- [x] New owner can register via **Email/Password** or **Google Sign-In** and receives a unique Registration Number (`authService.ts`, `SignupPage.tsx`).
- [x] Owner can log in with either Registration Number or Email (`LoginPage.tsx`).
- [x] Owner can create a restaurant profile with globally unique slug (`restaurants` + `slugs` collections, `RestaurantProfilePage.tsx`).
- [x] Cross-tenant isolation enforced by `firestore.rules` (`ownerId == request.auth.uid`).

### Menus, Categories & Dishes
- [x] Multiple independent menus per restaurant (`MenusListPage.tsx`).
- [x] Independent categories & items with drag-and-drop reordering for **both** (`MenuEditorPage.tsx`).
- [x] Safe category delete (move or delete dishes explicitly).
- [x] Menu duplication into Draft (`duplicateMenu` in `menuService.ts`).
- [x] Dishes support Veg/Non-Veg/Egg/Vegan, labels, sold-out toggle, structured variants (Half/Full), allergens, Today's Specials, and EN/KN/HI translations.

### Publishing, Activation & Scheduling
- [x] Draft menu is never publicly readable (enforced in `firestore.rules` + `evaluateMenuVisibility`).
- [x] Published + inactive menu is hidden; active + unpublished is hidden.
- [x] Deactivating one menu does not affect others; reactivating restores exact URL & QR.
- [x] Manual inactive status overrides schedule (unit-tested in `visibility.test.ts`).
- [x] Timezone-aware & overnight midnight-crossing schedule support (unit-tested).

### Permanent QR & Customer Menu
- [x] Permanent `/qr/:publicCode` routes survive menu edits, renaming, and pause/resume.
- [x] PNG download + 3 PDF layouts: A5 stand, A4 folded table tent, A4 4-up sticker grid (`MenuQrPage.tsx`).
- [x] Production base URL configured to `https://menumedia.web.app` (not localhost).
- [x] Zero-login, zero-ad, mobile-first public menu with search, dietary/allergen filters, language switcher, Today's Specials, Call/WhatsApp/Directions links.

### Extended Features Added
- [x] Multi-thermal-printer management (`/app/printers`): Owner Receipt (`80mm`) & Kitchen/Bar KOT (`58mm`), Browser Print / WebUSB / Web Bluetooth / LAN Bridge, category routing, ESC/POS bytes (unit-tested).
- [x] Live role-based Staff Sub-Platform (`/staff`): tamper-proof invite claiming, Availability Manager, Menu Editor inline prices, Analytics Viewer.
- [x] Counter & Staff Order / KOT Auto-Print (`/app/orders`, `/staff/orders`): routes tickets automatically to matching printers, skips non-matching stations, Order History & 1-click reprint.
- [x] Free offline owner JSON backup export (`SettingsPage.tsx`).

## Remaining Manual Steps (Owner Only)

- [ ] **A1.** Switch Windows Credential Manager to `karthiksg-web` and run `git push -u origin main`.
- [ ] **A2.** Confirm `menumedia.web.app` is listed under **Firebase Console → Authentication → Settings → Authorized domains**.
- [ ] **A3.** Walk through live browser smoke test on https://menumedia.web.app/ (Register/Google → create restaurant + 2 menus → publish & activate 1 → QR → change price → deactivate → reactivate).
- [ ] **A4.** Scan a generated QR code using real **Android** and **iPhone** camera apps.
- [ ] **A5.** Test print from physical **Owner Receipt** and **Kitchen KOT** thermal printers (`58mm` / `80mm`).
- [ ] **A6.** Review & customize `/privacy` and `/terms` before public promotion.
- [ ] **A7.** *(Optional free hardening)* Enable **Firebase App Check (reCAPTCHA v3)** in Firebase Console when traffic grows.
