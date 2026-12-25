# Contributing to MenuMedia

Thank you for helping build a free, open-source QR digital menu platform for local food businesses!

## How to Contribute

1. **Fork or branch** from `main`:
   ```bash
   git checkout -b feat/your-feature-name
   ```
2. **Keep changes focused and small.** Separate refactoring from new features.
3. **Never commit secrets.** Use `.env` locally (git-ignored) and update `.env.example` when adding new variable names.
4. **Never fake backend persistence.** Keep Firebase service calls inside `src/services/` and UI components clean.
5. **Run checks before opening a Pull Request:**
   ```bash
   npm run typecheck
   npm run lint
   npm run build
   ```
6. **Open a Pull Request** describing what changed, why, and how you tested it (include screenshots for UI changes).

## Project Structure

```
src/
├── components/
│   ├── layout/      # Marketing, Dashboard, BrandLogo, ProtectedRoute, FirebaseBanner
│   ├── pwa/         # InstallAppButton
│   └── ui/          # Reusable UI primitives (Button, Card, Modal, Badge, FormControls)
├── contexts/        # AuthContext
├── hooks/           # usePwaInstall
├── lib/             # utils.ts, visibility.ts (shared schedule + visibility engine)
├── pages/
│   ├── admin/       # Superadmin console (/admin)
│   ├── auth/        # Login (Registration ID / Email) & Signup
│   ├── dashboard/   # Owner sub-platform (/app/*)
│   ├── marketing/   # Main platform pages
│   ├── public/      # PublicMenuPage (/r/...) & QrResolverPage (/qr/...)
│   └── staff/       # Staff sub-platform shell (/staff)
├── services/        # Typed Firebase SDK modules (zero DB calls in UI components)
└── types/           # Shared TypeScript interfaces
```

## Good First Areas to Help With

- Phase 2 Staff Sub-Platform interactive views (Menu Editor / Availability Manager)
- Multi-language menu translations (Kannada, Hindi, Tamil, Telugu)
- Unit tests (Vitest) for `src/lib/visibility.ts` overnight & timezone scheduling
- Table-stand QR PDF template customization
