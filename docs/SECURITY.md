# Security & Access Control

Security rules live in `firestore.rules` and `storage.rules`.

## Key Guarantees

1. **Tenant Isolation:** Restaurant owners can only modify restaurants, menus, categories, items, and QR codes where `ownerId == request.auth.uid`.
2. **Draft Protection:** Public visitors can only read menus where `isPublished == true`, `isActive == true`, and parent restaurant `isSuspended != true`. Draft and inactive menus are blocked at the database rule level.
3. **Price & Input Validation:** Firestore rules require `price` to be a numeric value `>= 0`.
4. **Superadmin Protection:** Superadmin operations require a verified server-side Firebase custom claim (`request.auth.token.superadmin == true`). Users can never self-promote `role` or modify `isSuspended`.
5. **Staff Role Boundaries:** `restaurant_members` rules limit `availability_manager` staff strictly to toggling `isActive`, `scheduleEnabled`, `schedule`, and dish `isAvailable`.
6. **Upload Restrictions:** `storage.rules` restricts uploads to restaurant owners only, `< 5 MB`, and MIME types `image/(jpeg|png|webp|avif)`.
7. **QR Privacy:** `qr_codes` supports `get` for single code resolution while blocking public `list` enumeration.
8. **Zero Secrets in Frontend:** Never commit `.env` or Firebase Admin SDK service-account keys.
9. **Thermal Printer Isolation:** `printers` documents can only be created/updated/deleted by the restaurant owner (`canManageRestaurant`). Active staff can read printer configs to route future KOT tickets.
10. **Order & KOT Security:** `orders` can only be created/updated by the owner or active staff (`canManageAvailability`), require numeric `total >= 0`, and can only be deleted by the restaurant owner.

## Hardening Before Large Public Launch

- **App Check (Free Tier):** Enable **Firebase App Check → reCAPTCHA v3** in the Firebase Console to protect Firestore from automated scraping and abuse without upgrading from Spark.
- **Authorized Domains:** Ensure `menumedia.web.app` (and any custom domain) is listed under **Authentication → Settings → Authorized domains**.
- **Registration Number Lookup (Blaze-only upgrade path):** If scaling publicly, deploy `functions/resolveRegNumber.example.js` as an App-Check-enforced callable function and restrict direct client reads on `registration_numbers`.
- **Backups (Spark-safe):** Owners can download complete restaurant backups anytime via **Dashboard → Settings → Export Backup (JSON)**. On Blaze, schedule automated Firestore exports.
