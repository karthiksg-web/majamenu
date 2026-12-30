import { Link } from 'react-router-dom';
import { ExternalLink, Mail, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent } from '@/components/ui/Card';

const SECTIONS = [
  { id: 'introduction', number: 1, title: 'Introduction' },
  { id: 'information-collected', number: 2, title: 'Information We Collect' },
  { id: 'how-we-use', number: 3, title: 'How We Use Information' },
  { id: 'public-information', number: 4, title: 'Publicly Visible Information' },
  { id: 'firebase-third-party', number: 5, title: 'Firebase and Third-Party Services' },
  { id: 'cookies-storage', number: 6, title: 'Cookies, Local Storage and Browser Technologies' },
  { id: 'restaurant-responsibilities', number: 7, title: 'Customer Privacy and Restaurant Responsibilities' },
  { id: 'security', number: 8, title: 'Data Storage and Security' },
  { id: 'retention', number: 9, title: 'Data Retention' },
  { id: 'rights-deletion', number: 10, title: 'Your Privacy Rights and Data Deletion' },
  { id: 'children', number: 11, title: "Children's Privacy" },
  { id: 'international', number: 12, title: 'International Data Processing' },
  { id: 'changes', number: 13, title: 'Changes to This Privacy Policy' },
  { id: 'contact', number: 14, title: 'Contact and Privacy Complaints' },
  { id: 'related', number: 15, title: 'Related Documents' },
] as const;

export function PrivacyPage() {
  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      {/* Page Header */}
      <header className="space-y-4 border-b border-slate-200 pb-6">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-700">
          <ShieldCheck className="h-4 w-4" />
          Maja Menu Privacy Policy
        </div>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Privacy Policy
        </h1>
        <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
          Maja Menu respects the privacy of restaurant owners, staff members and customers. This
          policy transparently explains what information the application actually collects, stores,
          and processes.
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          <Badge variant="default">Last updated: 30 December 2026</Badge>
          <Badge variant="brand">Effective date: 30 December 2026</Badge>
        </div>
      </header>

      {/* Clickable Table of Contents */}
      <nav aria-label="Table of contents">
        <Card className="bg-slate-50/80">
          <CardContent className="pt-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Table of Contents
            </h2>
            <ol className="mt-3 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
              {SECTIONS.map((section) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToSection(section.id);
                    }}
                    className="inline-flex items-baseline gap-1.5 text-slate-700 transition-colors hover:text-brand-600 hover:underline"
                  >
                    <span className="font-mono text-xs text-slate-400">{section.number}.</span>
                    <span>{section.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </nav>

      {/* Privacy Policy Content */}
      <article className="space-y-8 text-sm leading-relaxed text-slate-700">
        <section id="introduction" className="scroll-mt-24 space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">1. Introduction</h2>
          <p>
            Maja Menu respects the privacy of restaurant owners, staff members and customers who
            use our platform.
          </p>
          <p>
            This Privacy Policy explains how Maja Menu collects, uses, stores, processes and
            protects information when users access our website, dashboard, public digital menus and
            ordering services. We aim to collect only information reasonably necessary to operate
            and improve our services.
          </p>
          <p>
            By using Maja Menu, you acknowledge this Privacy Policy. Website:{' '}
            <a
              href="https://majamenu.web.app"
              className="font-medium text-brand-600 hover:underline"
            >
              https://majamenu.web.app
            </a>
          </p>
        </section>

        <section id="information-collected" className="scroll-mt-24 space-y-4">
          <h2 className="font-display text-xl font-bold text-slate-900">
            2. Information We Collect
          </h2>
          <p>
            Depending on how you use Maja Menu, we may process the following categories of
            information.
          </p>

          <div className="space-y-2">
            <h3 className="font-semibold text-slate-900">A. Account Information</h3>
            <p>When restaurant owners register, we store and process:</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>Name and display name.</li>
              <li>Email address.</li>
              <li>Firebase Authentication user identifier (UID).</li>
              <li>Unique Registration Number (stored with email lookup to support Registration ID login).</li>
              <li>Google Sign-In profile information when Google Sign-In is used.</li>
              <li>Account creation and update timestamps.</li>
            </ul>
            <p>
              We do not ask users to provide passwords to Maja Menu support staff. Password
              verification is handled directly by Firebase Authentication.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="font-semibold text-slate-900">B. Restaurant Information</h3>
            <p>Restaurant owners may voluntarily provide:</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>Restaurant or business name and public URL slug.</li>
              <li>Restaurant logo and cover image.</li>
              <li>Address, city, state, country and timezone.</li>
              <li>Phone number and WhatsApp number.</li>
              <li>Opening hours, website and social media links.</li>
              <li>Appearance, theme, currency, default tax/GST and QR ordering preferences.</li>
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="font-semibold text-slate-900">C. Menu &amp; Image Information</h3>
            <p>We process menu information submitted by restaurant owners, including:</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>Menu names, categories, descriptions and language translations.</li>
              <li>Dish names, prices, variants, portion details and preparation times.</li>
              <li>Food photographs (by default, compressed client-side and stored inline inside Cloud Firestore documents on the free Spark plan; external URLs, Cloudinary or Firebase Storage are only used if explicitly configured).</li>
              <li>Dietary classifications, allergen tags, special labels, availability and serving schedules.</li>
            </ul>
            <p>
              Restaurant owners are responsible for ensuring they have permission to publish
              submitted content and images.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="font-semibold text-slate-900">D. Customer Order Information</h3>
            <p>When QR table ordering is enabled, order records written to Cloud Firestore include:</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>Order number, restaurant identifier and order source (<code>customer_qr</code> or <code>staff</code>).</li>
              <li>Menu items, quantities, unit prices, portions and optional per-item or order notes.</li>
              <li>Optional guest name (only if voluntarily entered for order callout).</li>
              <li>Order type (Dine-In, Takeaway or Counter) and table/token label.</li>
              <li>Subtotal, tax/GST, discount, total, order status, payment method and payment status.</li>
              <li>Order creation/update timestamps and printed thermal printer names.</li>
            </ul>
            <p>
              Customers can submit orders without creating a Maja Menu account. Maja Menu
              facilitates Pay at Counter and Counter UPI arrangements and does not directly collect
              or process card, bank or UPI credentials through a payment gateway. Please do not
              enter unnecessary sensitive personal information into order notes.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="font-semibold text-slate-900">E. Staff Information</h3>
            <p>When restaurant owners invite staff members, we store:</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>Staff email address and display name.</li>
              <li>Staff Firebase Authentication UID (once the invite is accepted).</li>
              <li>Assigned role (<code>availability_manager</code>, <code>menu_editor</code> or <code>analytics_viewer</code>).</li>
              <li>Restaurant association, invitation status and creation timestamp.</li>
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="font-semibold text-slate-900">F. Usage and Analytics Information</h3>
            <p>
              The application records privacy-conscious analytics directly in Cloud Firestore:
            </p>
            <ul className="list-disc space-y-1 pl-5">
              <li>
                Menu page views (strictly limited by Firestore rules to <code>restaurantId</code>,{' '}
                <code>menuId</code>, <code>qrCode</code>, <code>dateKey</code> (YYYY-MM-DD), and{' '}
                <code>createdAt</code>).
              </li>
              <li>QR code visit counts (<code>scanCount</code>).</li>
              <li>Aggregated order counts, sources, revenue and dish statistics derived from orders.</li>
            </ul>
            <p>
              Maja Menu application code does <strong>not</strong> install Google Analytics, Meta
              Pixel or third-party ad trackers, and does <strong>not</strong> store raw customer IP
              addresses. However, Google/Firebase infrastructure and Google Fonts may process
              standard technical request metadata (such as IP addresses and browser User-Agent) in
              their own service logs under their respective policies.
            </p>
          </div>
        </section>

        <section id="how-we-use" className="scroll-mt-24 space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">
            3. How We Use Information
          </h2>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Account creation, authentication and Registration ID login lookup.</li>
            <li>Restaurant profile, branding and multi-menu management.</li>
            <li>Generating and resolving permanent QR codes.</li>
            <li>Submitting, reviewing, notifying and managing restaurant orders.</li>
            <li>Enforcing role-based staff access and permissions.</li>
            <li>Formatting and dispatching thermal receipts and Kitchen Order Tickets (KOT).</li>
            <li>Computing restaurant sales, order and menu-view analytics.</li>
            <li>Maintaining platform security and preventing spam, fraud and misuse.</li>
            <li>Responding to support requests and improving the application.</li>
          </ul>
          <p>We do not sell restaurant or customer personal information.</p>
        </section>

        <section id="public-information" className="scroll-mt-24 space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">
            4. Publicly Visible Information
          </h2>
          <p>
            When a restaurant owner publishes and activates a menu, the following information
            becomes publicly accessible to anyone with the menu URL or QR code:
          </p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Restaurant name, slug, logo, cover image and description.</li>
            <li>Address, city, state, phone, WhatsApp, opening hours and social media links.</li>
            <li>Published menu categories, dishes, prices, variants, photos, dietary tags and allergen info.</li>
          </ul>
          <p>
            Restaurant owners should avoid placing private or confidential information inside
            public profile or menu fields.
          </p>
        </section>

        <section id="firebase-third-party" className="scroll-mt-24 space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">
            5. Firebase and Third-Party Services
          </h2>
          <p>Maja Menu uses the following infrastructure and browser-loaded services:</p>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong>Firebase Authentication (Google):</strong> Email/password sign-in, Google
              Sign-In, password resets and login sessions.
            </li>
            <li>
              <strong>Cloud Firestore (Google):</strong> Stores restaurant profiles, menus,
              categories, dishes (including inline compressed images by default), QR codes, orders,
              staff memberships, abuse reports and menu-view counts.
            </li>
            <li>
              <strong>Firebase Hosting (Google):</strong> Delivers the web application and static
              assets.
            </li>
            <li>
              <strong>Google Fonts:</strong> Pages load <code>Inter</code> and{' '}
              <code>Plus Jakarta Sans</code> webfonts from <code>fonts.googleapis.com</code> /{' '}
              <code>fonts.gstatic.com</code>.
            </li>
            <li>
              <strong>Optional Integrations (only when explicitly configured):</strong> Cloudinary
              unsigned image upload or Firebase Storage for images, and a user-configured local
              HTTP Print Bridge URL for LAN thermal printing (sent directly from the owner&apos;s
              browser).
            </li>
          </ul>
          <p className="text-xs text-slate-600">
            Google &amp; Firebase privacy references:{' '}
            <a
              href="https://firebase.google.com/support/privacy"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-brand-600 hover:underline"
            >
              Firebase Privacy &amp; Security
              <ExternalLink className="h-3 w-3" />
            </a>{' '}
            ·{' '}
            <a
              href="https://policies.google.com/privacy"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-brand-600 hover:underline"
            >
              Google Privacy Policy
              <ExternalLink className="h-3 w-3" />
            </a>
          </p>
        </section>

        <section id="cookies-storage" className="scroll-mt-24 space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">
            6. Cookies, Local Storage and Browser Technologies
          </h2>
          <p>
            Maja Menu does not set custom tracking cookies via <code>document.cookie</code>. The
            application uses standard browser storage for core functionality:
          </p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <strong>Firebase Auth storage:</strong> Keeps owners and staff signed in across page
              reloads.
            </li>
            <li>
              <strong><code>menumedia_active_restaurant_id</code> (localStorage):</strong> Remembers
              the currently selected restaurant in the owner dashboard (cleared on sign-out).
            </li>
            <li>
              <strong><code>majamenu_order_sound_prefs_v1</code> (localStorage):</strong> Stores QR
              order notification sound preferences (enabled/muted, tone, volume and repeat
              reminder).
            </li>
            <li>
              <strong><code>majamenu_cookie_consent_v1</code> (localStorage):</strong> Remembers
              your privacy banner choice (Accept All, Reject, or Customise).
            </li>
            <li>
              <strong>Service worker / PWA cache:</strong> Enables fast loading and installable
              Progressive Web App behaviour via Workbox.
            </li>
            <li>
              <strong>Browser hardware permissions:</strong> Used only when an owner explicitly
              pairs a USB (WebUSB) or Bluetooth (Web Bluetooth) thermal printer.
            </li>
          </ul>
        </section>

        <section id="restaurant-responsibilities" className="scroll-mt-24 space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">
            7. Customer Privacy and Restaurant Responsibilities
          </h2>
          <p>
            Restaurant owners operate their own independent businesses and control the content they
            publish and any optional customer information they ask diners to provide (such as a
            name for order callout or dietary notes).
          </p>
          <p>
            Restaurants should avoid requesting sensitive personal information in order notes and
            are responsible for complying with applicable privacy laws for their business.
            Customers should contact the relevant restaurant regarding how that restaurant handles
            order details.
          </p>
        </section>

        <section id="security" className="scroll-mt-24 space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">
            8. Data Storage and Security
          </h2>
          <p>Security controls implemented in the application include:</p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Firebase Authentication for owners, staff and superadmin accounts.</li>
            <li>Server-side Firestore Security Rules restricting reads and writes by role and restaurant ownership.</li>
            <li>Tamper-proof staff invite claiming bound to verified email addresses.</li>
            <li>Strict field validation for public customer QR order creation and menu view logging.</li>
            <li>Superadmin-only platform moderation protected by Firebase custom claims.</li>
          </ul>
          <p>
            No internet-based service can guarantee absolute security. Users should use strong
            passwords, protect their login credentials and revoke access for former staff promptly.
          </p>
        </section>

        <section id="retention" className="scroll-mt-24 space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">9. Data Retention</h2>
          <p>
            We retain account, restaurant, menu, staff, order and analytics records for as long as
            reasonably necessary to operate the service, maintain security, comply with legal
            obligations and resolve disputes.
          </p>
          <p>
            Restaurant owners can manually delete individual menus, categories, dishes, printers
            and staff records from the dashboard at any time. Full account deletion requests are
            handled manually upon email request; residual copies may remain temporarily in
            infrastructure logs or backups operated by Google/Firebase under their standard
            retention cycles.
          </p>
        </section>

        <section id="rights-deletion" className="scroll-mt-24 space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">
            10. Your Privacy Rights and Data Deletion
          </h2>
          <p>Depending on applicable law, you may request to:</p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Access or clarify the personal information associated with your account.</li>
            <li>Correct inaccurate account or restaurant details.</li>
            <li>Delete your account and associated data.</li>
            <li>Withdraw consent where processing is based on consent.</li>
            <li>Raise a privacy-related question or complaint.</li>
          </ul>
          <p>
            Note: There is currently no automated one-click &ldquo;Delete Account&rdquo; button in
            the dashboard. To request full account or data deletion, email{' '}
            <a
              href="mailto:projects.karthiksulakhe@gmail.com?subject=Privacy%20%2F%20Deletion%20Request%20%E2%80%94%20Maja%20Menu"
              className="font-semibold text-brand-600 hover:underline"
            >
              projects.karthiksulakhe@gmail.com
            </a>{' '}
            from your registered email address describing your request. We may verify your identity
            before processing. Please export a backup first using{' '}
            <strong>Dashboard → Settings → Export Backup (JSON)</strong>.
          </p>
        </section>

        <section id="children" className="scroll-mt-24 space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">
            11. Children&apos;s Privacy
          </h2>
          <p>
            Maja Menu is designed for restaurant businesses and their customers, not specifically
            for children. We do not knowingly solicit personal information directly from children.
            If you believe a child has submitted personal information through Maja Menu, please
            contact us so we can review and take appropriate action.
          </p>
        </section>

        <section id="international" className="scroll-mt-24 space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">
            12. International Data Processing
          </h2>
          <p>
            Firebase and other third-party infrastructure providers may process information in
            regions outside your country depending on their global hosting configuration. Please
            refer to Google&apos;s and Firebase&apos;s privacy documentation linked in Section 5
            for further details.
          </p>
        </section>

        <section id="changes" className="scroll-mt-24 space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">
            13. Changes to This Privacy Policy
          </h2>
          <p>
            We may update this Privacy Policy as features, data practices, third-party services or
            legal requirements change. The latest version will always be published at{' '}
            <a
              href="https://majamenu.web.app/privacy"
              className="font-medium text-brand-600 hover:underline"
            >
              https://majamenu.web.app/privacy
            </a>{' '}
            with the updated date shown at the top of the page.
          </p>
        </section>

        <section id="contact" className="scroll-mt-24 space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">
            14. Contact and Privacy Complaints
          </h2>
          <p>For privacy questions, data requests, concerns or complaints:</p>
          <Card className="border-brand-100 bg-brand-50/40">
            <CardContent className="space-y-2 pt-5 text-sm text-slate-700">
              <p className="font-display text-base font-bold text-slate-900">Maja Menu</p>
              <p>
                <strong>Creator:</strong> Karthik Sulakhe
              </p>
              <p className="flex flex-wrap items-center gap-1.5">
                <Mail className="h-4 w-4 text-brand-600" />
                <strong>Email:</strong>
                <a
                  href="mailto:projects.karthiksulakhe@gmail.com?subject=Privacy%20Request%20%E2%80%94%20Maja%20Menu"
                  className="font-medium text-brand-600 hover:underline"
                >
                  projects.karthiksulakhe@gmail.com
                </a>
              </p>
              <p>
                <strong>Suggested subject:</strong> Privacy Request — Maja Menu
              </p>
              <p>
                <strong>Website:</strong>{' '}
                <a
                  href="https://majamenu.web.app"
                  className="font-medium text-brand-600 hover:underline"
                >
                  https://majamenu.web.app
                </a>
              </p>
            </CardContent>
          </Card>
        </section>

        <section id="related" className="scroll-mt-24 space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">15. Related Documents</h2>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <Link to="/terms" className="font-semibold text-brand-600 hover:underline">
                Terms of Service
              </Link>
            </li>
            <li>
              <a
                href="https://github.com/karthiksg-web/majamenu/blob/main/LICENSE"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:underline"
              >
                MIT Open-Source License (GitHub)
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </li>
            <li>
              <a
                href="https://majamenu.web.app"
                className="font-semibold text-brand-600 hover:underline"
              >
                https://majamenu.web.app
              </a>
            </li>
          </ul>
        </section>
      </article>
    </div>
  );
}
