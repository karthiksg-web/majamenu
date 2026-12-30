# Maja Menu — Your menu. One scan away.

A free, open-source, mobile-first **QR Digital Menu Platform** for restaurants, hotels, cafés, bakeries, juice shops, food trucks, and other food businesses.

> A business creates and manages its menu once. Customers scan a permanent QR code to view the latest live menu — menu edits never require reprinting a QR code.

## Platform Architecture (Web + Installable PWA)

Built as a single modular **React + TypeScript + Vite + Tailwind CSS + Firebase** Progressive Web App (PWA) with cleanly separated experiences:

| Area | Route(s) | Purpose |
| --- | --- | --- |
| **Main Marketing Platform** | `/`, `/features`, `/how-it-works`, `/pricing`, `/privacy`, `/terms` | Public landing site, feature guide, free-plan overview |
| **Authentication** | `/login`, `/signup` | Firebase Auth with unique **Registration Number** + Email login |
| **Restaurant Owner Sub-Platform (PWA)** | `/app/*` | Installable dashboard for profile, multiple menus, categories, items, schedules, QR generator, appearance, **thermal printers (Owner Receipt & Kitchen KOT)**, analytics, and settings |
| **Staff Sub-Platform (Phase 2)** | `/staff` | Dedicated workspace shell ready for `menu_editor`, `availability_manager`, and `analytics_viewer` roles |
| **Platform Superadmin** | `/admin` | Protected by Firebase custom claim (`superadmin == true`) |
| **Public Customer Menu** | `/r/:restaurantSlug/:menuSlug`, `/qr/:qrCodeId` | Zero-install, zero-ad, mobile-first live menu & permanent QR resolver |

## Quick Start for Developers

### Prerequisites

- **Node.js** 20+ (tested on Node 24)
- **npm** 10+
- A free **Firebase** project (Auth, Cloud Firestore, Storage)

### 1. Clone & install

```bash
git clone https://github.com/karthiksg-web/majamenu.git
cd menumedia
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env` and fill in your Firebase Web App credentials:

```bash
cp .env.example .env
```

> **Never commit `.env` or Firebase service-account keys.** Without `.env`, the UI loads cleanly with a clear "Firebase setup pending" banner so contributors can review UI changes without fake mock data.

### 3. Run locally

```bash
npm run dev
```

### 4. Verify quality checks

```bash
npm run typecheck
npm run lint
npm run build
```

## Firebase Backend Setup

1. Create a Firebase project in the [Firebase Console](https://console.firebase.google.com/).
2. Enable **Authentication → Email/Password**.
3. Create a **Cloud Firestore** database.
4. Enable **Firebase Storage** for logos, covers, and dish images.
5. Deploy security rules and indexes:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes,storage:rules
   ```

## Documentation

- [Product Specification](docs/PRODUCT_SPEC.md)
- [Database Schema (Firestore)](docs/DATABASE.md)
- [Security & Rules](docs/SECURITY.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Contributing Guide](CONTRIBUTING.md)

## Author & Contributing

This software is built by **Karthik Sulakhe**.  
If you'd like to contribute, share feedback, or send some love, reach out at [projects.karthiksulakhe@gmail.com](mailto:projects.karthiksulakhe@gmail.com).

## License

Released under the [MIT License](LICENSE) — free for commercial and non-commercial use, modification, and community collaboration.
