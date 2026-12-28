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

- Move `registration_numbers` lookup from client `get` to a rate-limited Firebase Callable Function to eliminate registration-ID-to-email enumeration.
- Configure Firebase App Check (reCAPTCHA Enterprise) to reduce abuse/automated scraping.
- Enable scheduled Firestore backups and define a retention/deletion policy for `menu_views`.
