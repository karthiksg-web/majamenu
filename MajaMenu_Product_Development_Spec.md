# MenuMate --- Product & Development Specification

> **Purpose:** Build a free, mobile-first and pc / tablet QR digital menu platform for
> hotels, restaurants, cafés, bakeries, juice shops, food trucks and
> other food businesses.
>
> **Primary promise:** A business creates and manages its menu once.
> Customers scan a permanent QR code to see the latest published menu.
> Menu edits never require printing a new QR code.

------------------------------------------------------------------------

## 1. Product vision

MenuMedia is a multi-tenant SaaS application. Each business can create
its restaurant profile, manage one or more menus, organize categories
and dishes, publish or deactivate menus, publish or deactivate items/dish/food items inside the menu, generate QR codes, and share a
public mobile-friendly menu.

Customers do not need an account or app. They scan a QR code using their
phone camera and open the menu in a browser.

### Core principles

-   Free core digital menu functionality.
-   Simple enough for a small local restaurant owner to use.
-   Mobile-first customer experience.
-   Permanent QR URLs; menu content is fetched live.
-   Secure separation of each business's data.
-   Fast, accessible and lightweight public menu pages.
-   Build a reliable MVP first; keep advanced features modular.

### Product name

Working name: **MenuMedia**

Tagline: **Your menu. One scan away.**

The name, logo and domain are provisional. Check trademark and domain
availability before public launch.

------------------------------------------------------------------------

## 2. User roles and permissions

### 2.1 Platform superadmin

The platform owner can:

-   View total registered businesses.
-   View active, inactive and suspended accounts.
-   View aggregate counts of menus and menu items.
-   Monitor storage and usage.
-   Suspend or restore accounts when necessary.
-   Review abuse reports.
-   Manage platform-wide settings.

Superadmin access must be protected and must never be granted based only
on a user-editable profile field.

### 2.2 Restaurant owner

A restaurant owner can:

-   Register and log in.
-   Create and edit a business profile.
-   Manage multiple menus.
-   Create, edit, reorder and delete categories.
-   Create, edit, reorder and delete food items.
-   Upload restaurant and food images.
-   Publish, activate and deactivate menus.
-   Configure menu availability schedules.
-   Generate and download QR codes.
-   Customize menu appearance.
-   Preview the customer-facing menu.
-   View basic menu analytics.
-   Manage account settings.

### 2.3 Restaurant staff (later phase)

Allow an owner to invite staff and assign permissions such as:

-   Menu editor.
-   Menu availability manager.
-   Read-only analytics viewer.

### 2.4 Customer

Customers:

-   Do not need to register.
-   Can open a public menu from a QR code or URL.
-   Can browse categories and dishes.
-   Can search menu items.
-   Can view prices, descriptions, images and availability.
-   Can switch language when translations are available.
-   Can contact the restaurant.

Do not require customers to install an app.

------------------------------------------------------------------------

## 3. Application areas

Build three separate experiences.

### 3.1 Marketing website

Suggested routes:

-   `/` --- landing page.
-   `/features` --- feature overview.
-   `/how-it-works` --- owner and customer workflow.
-   `/pricing` --- explain the free core plan and fair-use limits.
-   `/login` --- sign in.
-   `/signup` --- create account.
-   `/privacy` --- privacy policy.
-   `/terms` --- terms of service.

Landing page sections:

1.  Hero: "Your menu. One scan away."
2.  Short explanation of QR menus.
3.  How it works: create menu → generate QR → display at table.
4.  Feature highlights.
5.  Mobile menu preview.
6.  FAQ.
7.  Clear sign-up call to action.

### 3.2 Restaurant dashboard

Suggested routes:

-   `/app` --- overview.
-   `/app/restaurant` --- restaurant profile.
-   `/app/menus` --- all menus.
-   `/app/menus/new` --- create menu.
-   `/app/menus/:menuId` --- menu editor.
-   `/app/menus/:menuId/categories` --- category management.
-   `/app/menus/:menuId/items` --- item management.
-   `/app/menus/:menuId/qr` --- QR management.
-   `/app/appearance` --- branding and themes.
-   `/app/analytics` --- basic analytics.
-   `/app/settings` --- account and preferences.

Use a responsive sidebar on desktop and a compact navigation pattern on
mobile.

### 3.3 Public customer menu

Suggested routes:

-   `/r/:restaurantSlug/:menuSlug` --- public menu.
-   `/qr/:qrCodeId` --- stable QR redirect/landing route.

The QR route must resolve to the correct menu and must not contain menu
data itself. Do not encode menu content into the QR code.

------------------------------------------------------------------------

## 4. Essential MVP features

### 4.1 Authentication
-   Initial Issue The Unique number of registration number and same registation number need to be use for login 
-   Email and password registration.
-   Login and logout.
-   Email verification.
-   Password reset.
-   Protected dashboard routes.
-   Clear loading, empty and error states.

Use Firebase Auth.

### 4.2 Restaurant profile

Fields:

-   Business name (required).
-   Unique public slug (required).
-   Business type: hotel, restaurant, café, bakery, juice shop, food
    truck, other.
-   Short description.
-   Logo.
-   Cover image.
-   Phone number.
-   WhatsApp number (optional).
-   Address.
-   City and state.
-   Country.
-   Opening hours (optional).
-   Social links (optional).

Allow the owner to preview the public restaurant identity.

### 4.3 Multiple menu management

An owner can create multiple menus for one restaurant, for example:

-   Breakfast.
-   Lunch.
-   Dinner.
-   Beverages.
-   Desserts.
-   Weekend specials.
-   Seasonal menu.

Menu fields:

-   Menu name.
-   Description.
-   Language.
-   Cover image (optional).
-   Theme.
-   Draft/published status.
-   Manual active/inactive status.
-   Optional availability schedule.
-   Created and updated timestamps.

Provide menu cards with:

-   Menu name.
-   Number of categories.
-   Number of items.
-   Draft/published status.
-   Active/inactive status.
-   Schedule status.
-   Preview action.
-   Edit action.
-   QR action.
-   More actions menu.

### 4.4 Menu lifecycle: draft, published, active and inactive

These are distinct concepts and must not be merged into one boolean.

**Draft** - The menu is being prepared. - It is not publicly visible. -
It cannot be activated for customers until published.

**Published** - The owner has approved the menu for public use. -
Publishing alone does not necessarily make it currently available.

**Active** - The owner has manually enabled the menu. - It is eligible
to be shown to customers, subject to publication, schedule and
restaurant/account status.

**Inactive** - The owner has manually disabled the menu. - The menu is
hidden from customers. - Existing QR code remains valid but shows a
friendly unavailable message.

Recommended public visibility rule:

`publicly_visible = restaurant_is_allowed AND menu_is_published AND menu_is_active AND schedule_allows_access`

If scheduling is disabled, the schedule condition passes.

#### Required menu controls

Every menu must have its own independent controls:

-   Publish / Unpublish.
-   Activate / Deactivate.
-   Enable / Disable schedule.
-   Preview.
-   Edit.
-   QR code.

Expected behavior:

1.  Owner can create many menus.
2.  Each menu can be activated or deactivated independently.
3.  Activating one menu must not automatically activate another.
4.  Deactivating a menu hides it from public customers.
5.  Deactivation must not delete the menu, categories, items or QR code.
6.  Reactivating a published menu restores the same public URL and QR
    code.
7.  A draft cannot become public just by toggling active.
8.  Unpublishing a menu hides it even if its active flag remains true.
9.  Show a confirmation when an action will make a live menu
    unavailable.
10. Clearly explain why a menu is unavailable: draft, unpublished,
    manually inactive, outside schedule or restaurant suspended.

Suggested UI labels:

-   `Draft`
-   `Published`
-   `Active`
-   `Inactive`
-   `Scheduled`
-   `Currently unavailable`

Avoid ambiguous single labels such as "Enabled" that combine publishing
and activation.

### 4.5 Menu scheduling

Scheduling is an optional feature. Manual activation remains available.

Allow owners to set:

-   Days of week.
-   Start time.
-   End time.
-   Business timezone.
-   Schedule enabled/disabled.

Example:

  Menu               Days               Time
  ------------------ ------------------ --------------
  Breakfast          Every day          07:00--11:00
  Lunch              Every day          12:00--15:00
  Dinner             Every day          19:00--23:00
  Weekend specials   Saturday, Sunday   10:00--22:00

Rules:

-   Use the restaurant's configured timezone, not the customer's device
    timezone.
-   Handle schedules that cross midnight.
-   A schedule must never override a manual inactive state.
-   Manual deactivation always wins.
-   Show the next availability time when possible.
-   If scheduling is disabled, manual activation controls availability.
-   Test daylight-saving behavior for supported timezones.

### 4.6 Categories

Each menu can contain multiple categories.

Examples:

-   Breakfast.
-   Starters.
-   Main course.
-   South Indian.
-   North Indian.
-   Rice and noodles.
-   Beverages.
-   Desserts.

Category fields:

-   Name.
-   Description (optional).
-   Image (optional).
-   Sort order.
-   Visibility status.

Actions:

-   Add category.
-   Edit category.
-   Reorder by drag and drop.
-   Delete category.
-   Confirm before deleting a category that contains dishes.

Do not silently delete dishes when deleting a category. Offer a clear
choice to move or delete its items.

### 4.7 Food items

Fields:

-   Dish name (required).
-   Description.
-   Price (required, non-negative).
-   Food image (optional).
-   Category.
-   Food type: vegetarian, non-vegetarian, egg, vegan or other.
-   Availability: available/unavailable.
-   Labels: bestseller, new, chef's special, spicy.
-   Sort order.
-   Optional preparation time.
-   Optional allergen information.
-   Optional portion/variant details.

Actions:

-   Add item.
-   Edit item.
-   Duplicate item.
-   Delete item.
-   Mark available/unavailable.
-   Reorder items.
-   Preview item.

Validation:

-   Price must be a valid non-negative decimal.
-   Name cannot be blank.
-   Image file types and size must be restricted.
-   Do not expose private storage paths or credentials.
-   Display currency consistently, initially INR (₹).

### 4.8 QR code management

Each menu gets a stable QR URL.

Example:

`https://your-domain.com/qr/unique-code`

Requirements:

-   Generate a QR code for a selected menu.
-   Keep QR destination stable even if the menu name or description
    changes.
-   Download QR as PNG.
-   Download print-ready PDF.
-   Provide a high-resolution print option.
-   Optional restaurant logo in the QR center, with error correction
    configured appropriately.
-   Preview QR before download.
-   Allow labels such as "Table 1", "Table 2" or "Main Entrance" in a
    future table-specific QR feature.
-   Test every generated QR on real phones before release.

Important: A QR code must never point to a temporary preview URL or
local development URL.

### 4.9 Public customer menu

Design mobile-first. Most customers will open it from a phone camera.

Include:

-   Restaurant logo and name.
-   Cover image (optional).
-   Restaurant description.
-   Menu name.
-   Language selector when translations exist.
-   Category navigation.
-   Search field.
-   Dish image.
-   Dish name.
-   Description.
-   Price.
-   Veg/non-veg/egg/vegan indicator.
-   Bestseller/new/special labels.
-   Unavailable item treatment.
-   Contact and WhatsApp links.
-   Address/location link when provided.

Customer experience:

-   No login.
-   No forced app installation.
-   No intrusive popups.
-   No advertisements in the menu.
-   Fast loading on mobile networks.
-   Accessible text contrast and readable font sizes.
-   Graceful fallback if an image is missing.

If a menu is not publicly available, show a branded page explaining that
the menu is currently unavailable. Do not reveal private draft content
or internal status details.

------------------------------------------------------------------------

## 5. Dashboard UX and dialogs

Use consistent dialogs, drawers or sheets. On mobile, dialogs should
become full-screen sheets where appropriate.

### Required dialogs

  Dialog              Inputs/actions
  ------------------- ------------------------------------------------------
  Create restaurant   Name, type, phone, address, logo
  Edit restaurant     Update profile
  Create menu         Name, description, language, cover
  Edit menu           Update menu details
  Publish menu        Confirm publication
  Unpublish menu      Explain public menu will be hidden
  Activate menu       Confirm activation
  Deactivate menu     Explain QR remains but menu becomes unavailable
  Schedule menu       Days, start/end time, timezone
  Add category        Category name, description
  Edit category       Update details
  Delete category     Move or delete contained items
  Add food item       Name, description, price, category, image, food type
  Edit food item      Update item details
  Duplicate item      Choose destination category
  Delete item         Confirm deletion
  Item availability   Available/unavailable
  Generate QR         Select menu and QR design
  Download QR         PNG or PDF
  Theme settings      Colors, fonts, layout
  Language settings   Available languages
  Unsaved changes     Save, discard or continue editing

### Dialog interaction requirements

-   Validate fields inline.
-   Keep primary action clear.
-   Disable submit while saving.
-   Show success/error notifications.
-   Preserve entered values when a recoverable error occurs.
-   Warn before destructive actions.
-   Support keyboard navigation and focus management.
-   Do not use browser `alert()` or `confirm()` for normal product
    interactions.

### Example menu card

Each menu card should show:

-   Menu name.
-   Category and dish counts.
-   Published/draft badge.
-   Active/inactive toggle.
-   Schedule indicator.
-   Preview button.
-   Edit button.
-   QR button.
-   More menu: duplicate, unpublish, delete.

The active toggle must be visually distinct from the publish status.

------------------------------------------------------------------------

## 6. Suggested dashboard layout

### Overview page

Summary cards:

-   Total menus.
-   Published menus.
-   Active menus.
-   Total dishes.
-   QR visits/scans (when analytics is implemented).

Quick actions:

-   Create menu.
-   Add dish.
-   Preview public menu.
-   Download QR.

Recent activity:

-   Menu updated.
-   Dish added.
-   Price changed.
-   Menu activated/deactivated.

### Menus page

-   Search menus.
-   Filter by all, draft, published, active and inactive.
-   Create menu button.
-   Menu cards or responsive table.
-   Independent activation controls.
-   Clear empty state with "Create your first menu".

### Menu editor

Use a clear layout:

-   Menu details at top.
-   Publish and activation controls.
-   Categories in a left panel or top navigation.
-   Items in the main content area.
-   Preview action always easy to find.
-   Save state indicator.

### Appearance page

Initial theme options:

-   Classic.
-   Minimal.
-   Premium.
-   Café.
-   Dark.
-   Traditional.

Allow basic customization:

-   Primary color.
-   Background color.
-   Font pairing.
-   Card layout.
-   Image aspect ratio.

Keep the first release focused; do not build an unrestricted visual page
builder.

------------------------------------------------------------------------

## 7. Recommended technology stack

Use the following stack for the MVP:

### Frontend

-   React.
-   TypeScript.
-   Vite.
-   Tailwind CSS.
-   shadcn/ui.
-   React Router.

### Backend and data

-   Firebase.
-   PostgreSQL.
-   Firebase Auth.
-   Firebase Storage.
-   Firebase Row Level Security (RLS).

### Supporting libraries

  Need                  Suggested library
  --------------------- -------------------
  Forms                 React Hook Form
  Validation            Zod
  QR generation         qrcode.react
  Icons                 lucide-react
  Notifications         Sonner
  Drag and drop         dnd-kit
  Charts                Recharts
  Date/time             date-fns
  Data fetching/cache   TanStack Query

### Hosting

-   Frontend: Cloudflare Pages or another suitable static frontend host.
-   Database/auth/storage: Firebase.
-   Use a real production domain before generating customer QR codes.

Check current free-tier quotas, commercial terms, storage limits,
bandwidth limits and inactivity policies before launch. "Free to use"
does not mean unlimited infrastructure.

### Architecture guidance

-   Use Firebase directly from the frontend through a typed service
    layer.
-   Keep database calls out of UI components.
-   Use reusable hooks and services.
-   Keep public menu queries separate from owner dashboard queries.
-   Never expose the Firebase service-role key in browser code.
-   Use migrations for all schema changes.
-   Keep secrets in environment variables.
-   Provide `.env.example` without real credentials.

------------------------------------------------------------------------

## 8. Database design

Use UUID primary keys and foreign keys. Include timestamps and indexes
where appropriate.

### 8.1 `restaurants`

-   `id` UUID primary key.
-   `owner_id` UUID references `auth.users`.
-   `name` text, required.
-   `slug` text, unique, required.
-   `business_type` text.
-   `description` text.
-   `logo_url` text.
-   `cover_url` text.
-   `phone` text.
-   `whatsapp` text.
-   `address` text.
-   `city` text.
-   `state` text.
-   `country` text.
-   `timezone` text, default `Asia/Kolkata`.
-   `is_suspended` boolean, default false.
-   `created_at` timestamptz.
-   `updated_at` timestamptz.

### 8.2 `restaurant_members` (recommended early)

-   `id` UUID primary key.
-   `restaurant_id` UUID references restaurants.
-   `user_id` UUID references auth.users.
-   `role` text.
-   `created_at` timestamptz.

Use this table to support multiple owners/staff later. For a very small
MVP, owner-only access can be implemented first, but design
authorization so it can expand.

### 8.3 `menus`

-   `id` UUID primary key.
-   `restaurant_id` UUID references restaurants.
-   `name` text, required.
-   `slug` text.
-   `description` text.
-   `language` text, default `en`.
-   `theme` text, default `classic`.
-   `cover_url` text.
-   `is_published` boolean, default false.
-   `is_active` boolean, default false.
-   `schedule_enabled` boolean, default false.
-   `available_from` time, nullable.
-   `available_until` time, nullable.
-   `available_days` integer array or normalized schedule table.
-   `created_at` timestamptz.
-   `updated_at` timestamptz.

Add a unique constraint appropriate to the public route, such as unique
`(restaurant_id, slug)`.

For complex weekly schedules and exceptions, prefer a separate
`menu_schedules` table rather than overloading the menu record.

### 8.4 `categories`

-   `id` UUID primary key.
-   `menu_id` UUID references menus.
-   `name` text, required.
-   `description` text.
-   `image_url` text.
-   `sort_order` integer, default 0.
-   `is_visible` boolean, default true.
-   `created_at` timestamptz.
-   `updated_at` timestamptz.

### 8.5 `menu_items`

-   `id` UUID primary key.
-   `category_id` UUID references categories.
-   `name` text, required.
-   `description` text.
-   `price` numeric(10,2), required, check price \>= 0.
-   `image_url` text.
-   `food_type` text.
-   `is_available` boolean, default true.
-   `labels` text array.
-   `allergens` text array.
-   `sort_order` integer, default 0.
-   `created_at` timestamptz.
-   `updated_at` timestamptz.

### 8.6 `qr_codes`

-   `id` UUID primary key.
-   `menu_id` UUID references menus.
-   `public_code` text, unique, random and non-guessable.
-   `label` text.
-   `created_at` timestamptz.
-   `is_revoked` boolean, default false.

A menu should retain its QR code when it is deactivated or reactivated.
Do not create a new QR code every time its status changes.

### 8.7 Later tables

-   `menu_views` --- privacy-conscious analytics.
-   `menu_translations` --- translated menu content.
-   `menu_item_variants` --- sizes and add-ons.
-   `menu_schedules` --- weekly schedules and exceptions.
-   `restaurant_settings` --- branding and preferences.
-   `audit_logs` --- important owner/admin actions.

### Data integrity

-   Use foreign keys.
-   Define delete behavior carefully.
-   Avoid orphaned images and records.
-   Use database transactions for multi-step destructive actions.
-   Add indexes on owner/restaurant/menu foreign keys and public
    slugs/codes.
-   Store prices as numeric, never floating-point.
-   Keep timestamps in UTC; interpret schedules using the restaurant
    timezone.

------------------------------------------------------------------------

## 9. Security and privacy requirements

Security is a release blocker, not a later enhancement.

### Firebase RLS

Enable RLS on all tables containing tenant-owned data.

Policies must ensure:

-   A user can only view and modify restaurants they own or are
    authorized to manage.
-   A user cannot change another restaurant's menu by guessing its UUID.
-   Categories and items inherit authorization through their parent menu
    and restaurant.
-   Public visitors can only read data belonging to a permitted,
    published, active menu.
-   Public visitors cannot read drafts or inactive menus.
-   Public visitors cannot insert, update or delete menu content.
-   QR resolution only reveals public menu content when the visibility
    rules pass.
-   Superadmin operations require a trusted server-side authorization
    mechanism.

Do not trust `owner_id`, role, restaurant ID or price values supplied by
the browser without database authorization and validation.

### Additional safeguards

-   Validate all inputs.
-   Restrict image types and sizes.
-   Rate-limit sensitive public endpoints where possible.
-   Use non-guessable QR identifiers.
-   Avoid exposing private account information on public pages.
-   Add a privacy policy and terms before public launch.
-   Provide account/data deletion process.
-   Do not collect unnecessary personal data from customers.
-   Avoid invasive tracking.

------------------------------------------------------------------------

## 10. QR and public visibility logic

Use one shared, tested function or database view to determine whether a
menu can be displayed publicly.

Conceptual logic:

``` ts
function canDisplayMenu(menu, restaurant, now) {
  if (restaurant.is_suspended) return false;
  if (!menu.is_published) return false;
  if (!menu.is_active) return false;

  if (menu.schedule_enabled && !isWithinSchedule(menu, now)) {
    return false;
  }

  return true;
}
```

This is conceptual pseudocode, not a substitute for database security.
Enforce public visibility in the database/RLS or a trusted server-side
endpoint as well as in the UI.

### QR behavior

-   Active and published: show the menu.
-   Inactive: show "This menu is currently unavailable."
-   Draft/unpublished: do not reveal content.
-   Outside schedule: show "This menu is not available at this time" and
    next availability if known.
-   Suspended restaurant: show a generic unavailable page.
-   Revoked QR: show an invalid QR page.

The QR URL remains unchanged when a menu is edited, deactivated or
reactivated.

------------------------------------------------------------------------

## 11. Analytics

MVP analytics can be simple:

-   Menu page views.
-   Views by menu.
-   Daily/weekly trend.
-   QR code identifier when available.
-   Most viewed menu.

Do not claim that every page view is a unique person or a confirmed QR
scan. A QR scan and a page view are not identical. Explain analytics
labels accurately.

Use privacy-conscious aggregate analytics. Avoid storing raw IP
addresses unless there is a clear, lawful need and retention policy.

------------------------------------------------------------------------

## 12. Future features --- not MVP blockers

Plan the architecture so these can be added later:

1.  Multiple languages: Kannada, English, Hindi and more.
2.  AI-assisted menu creation from a photo or PDF.
3.  AI food descriptions and translation suggestions.
4.  Food item variants: half/full, small/medium/large.
5.  Add-ons and extras.
6.  Allergy and dietary filters.
7.  Table-specific QR codes.
8.  QR table stand designer.
9.  Breakfast/lunch/dinner scheduling.
10. Today's specials.
11. Bestseller and chef's special labels.
12. Customer feedback.
13. WhatsApp ordering.
14. Online ordering and payments.
15. Multi-branch management.
16. POS integrations.
17. Custom domains.
18. Premium themes and white-label options.

Do not build ordering, delivery, payments or POS in the first MVP.

------------------------------------------------------------------------

## 13. Free platform strategy

Keep the core product free:

-   Restaurant registration.
-   Multiple menus.
-   Category and dish management.
-   Menu editing.
-   Publish/activate/deactivate.
-   Permanent QR codes.
-   QR downloads.
-   Public menu hosting.
-   Basic themes.
-   Basic analytics.

Use fair-use limits for:

-   Image storage.
-   Image size.
-   Bandwidth.
-   Excessive automated requests.
-   Abuse and spam.

Potential optional paid features later:

-   Premium themes.
-   Custom domains.
-   White-label branding.
-   Advanced analytics.
-   Additional storage.
-   Custom QR stand templates.

Do not place advertisements inside customer-facing restaurant menus.

Never promise unlimited free hosting unless infrastructure and costs
genuinely support it.

------------------------------------------------------------------------

## 14. Visual design direction

### Dashboard

Use a modern, clean SaaS interface:

-   White or very light neutral background.
-   Royal blue as primary accent.
-   Dark readable text.
-   Subtle borders and shadows.
-   Rounded cards and dialogs.
-   Consistent spacing.
-   Lucide icons.
-   Clear status badges.
-   Responsive desktop/tablet/mobile layouts.

Avoid excessive gradients, glass effects and decorative animations.

### Customer menu

Use a separate visual system optimized for food discovery:

-   Large readable dish names.
-   Clear prices.
-   Attractive food photography.
-   Compact category navigation.
-   High-contrast availability labels.
-   Minimal distractions.
-   Fast loading.
-   Elegant restaurant branding.

The restaurant owner should be able to preview the exact public customer
experience before publishing.

### Accessibility

-   Keyboard-accessible controls.
-   Visible focus states.
-   Proper labels.
-   Good color contrast.
-   Useful image alt text.
-   Status must not rely on color alone.
-   Responsive text sizes and touch targets.

------------------------------------------------------------------------

## 15. Development plan

Build in stages and keep each stage working.

### Stage 1 --- Project foundation

-   Create Vite React TypeScript project.
-   Configure Tailwind and shadcn/ui.
-   Configure routing.
-   Configure Firebase client.
-   Add environment variable template.
-   Establish folder structure.
-   Create initial migrations.
-   Add authentication.
-   Implement RLS and test it.

### Stage 2 --- Restaurant profile

-   Registration flow.
-   Create restaurant.
-   Edit restaurant.
-   Public slug validation.
-   Logo and cover uploads.

### Stage 3 --- Menu management

-   Create multiple menus.
-   Menu cards.
-   Menu editor.
-   Categories CRUD.
-   Food item CRUD.
-   Image uploads.
-   Reordering.
-   Preview.

### Stage 4 --- Menu lifecycle

-   Draft/published state.
-   Independent active/inactive switch.
-   Publish/unpublish confirmation.
-   Inactive public page.
-   Schedule configuration.
-   Timezone-aware availability.
-   Tests for all visibility combinations.

### Stage 5 --- QR and customer menu

-   Generate stable QR codes.
-   QR downloads.
-   QR resolution.
-   Public menu page.
-   Mobile responsiveness.
-   Search and category navigation.
-   Availability display.
-   Contact links.

### Stage 6 --- Launch readiness

-   Basic analytics.
-   Empty/loading/error states.
-   Accessibility checks.
-   RLS and tenant-isolation tests.
-   QR testing on real devices.
-   Performance checks.
-   Privacy policy and terms.
-   Production deployment.
-   Backups and recovery plan.

------------------------------------------------------------------------

## 16. Acceptance criteria

Do not consider the MVP complete until all these workflows work.

### Account and ownership

-   A new owner can register and log in.
-   An owner can create a restaurant.
-   A second user cannot access the first owner's private data.
-   A user cannot edit another restaurant's records by changing IDs in a
    request.

### Menus

-   An owner can create at least two menus.
-   Each menu can have its own categories and items.
-   Each menu can be edited independently.
-   Categories and dishes can be reordered.
-   Items can be marked unavailable without deletion.

### Publishing and activation

-   A draft menu is never public.
-   A published but inactive menu is not public.
-   An active but unpublished menu is not public.
-   A published and active menu is public when its schedule permits.
-   Deactivating one menu does not affect another.
-   Reactivating a menu restores the same URL and QR.
-   Manual inactive status overrides the schedule.
-   Unpublishing hides a menu even if active remains true.

### QR

-   Each menu can have a permanent QR.
-   QR destination survives menu edits and renaming.
-   Deactivation does not destroy the QR.
-   QR works on Android and iPhone camera apps.
-   QR does not point to localhost or preview environments.

### Customer experience

-   Customers can browse without signing in.
-   Public pages are responsive.
-   Unavailable menus do not leak draft content.
-   Prices and item availability are current.
-   Missing images do not break the page.

### Production

-   RLS is enabled and tested.
-   No service-role key exists in frontend bundles.
-   Errors are handled gracefully.
-   Environment variables are documented.
-   Database migrations are committed.
-   Deployment URL and QR destination are production-ready.

------------------------------------------------------------------------

## 17. Instructions for Antigravity

Use this document as the product source of truth.

### How to build

1.  Inspect the existing workspace before creating or changing files.
2.  If an application already exists, preserve working functionality and
    adapt it rather than replacing it blindly.
3.  Create a concise implementation plan and identify dependencies.
4.  Build the application in the stages described above.
5.  Work in small, verifiable steps.
6.  Create reusable components and typed service modules.
7.  Use database migrations for schema changes.
8.  Implement RLS before connecting real user data.
9.  Never use mock data as if it were saved production data.
10. If Firebase credentials are unavailable, build the interface and
    clearly mark the integration as pending. Do not pretend
    authentication or saving works.
11. Do not hardcode secrets.
12. Do not leave important buttons decorative or non-functional.
13. Include loading, empty, success and error states.
14. Test the complete owner-to-customer QR workflow.
15. Run type checks, linting and production build; fix errors before
    declaring completion.
16. Document setup, environment variables, migrations, deployment and
    known limitations.

### Required project documentation

Create and maintain:

-   `README.md` --- setup and run instructions.
-   `docs/PRODUCT_SPEC.md` --- this product specification.
-   `docs/DATABASE.md` --- schema and relationships.
-   `docs/SECURITY.md` --- RLS and authorization rules.
-   `docs/DEPLOYMENT.md` --- production deployment.
-   `.env.example` --- required environment variable names only.

### Final instruction

Prioritize a fully working, secure MVP over a large collection of
unfinished features.

The most important end-to-end demonstration must be:

**Owner registers → creates restaurant → creates two menus → adds
categories and dishes → publishes and activates one menu → generates QR
→ customer scans QR → customer sees menu → owner changes a dish price →
customer refreshes the same QR URL and sees the updated price → owner
deactivates the menu → customer sees an unavailable message → owner
reactivates it → the same QR works again.**

Build this workflow reliably before adding advanced features.
