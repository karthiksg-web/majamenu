import { Link } from 'react-router-dom';
import { FileText, Mail } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent } from '@/components/ui/Card';

const SECTIONS = [
  { id: 'introduction', number: 1, title: 'Introduction and Acceptance' },
  { id: 'eligibility', number: 2, title: 'Eligibility and Account Registration' },
  { id: 'free-service', number: 3, title: 'Free Service and Fair Usage' },
  { id: 'restaurant-content', number: 4, title: 'Restaurant Content and Responsibilities' },
  { id: 'qr-codes', number: 5, title: 'QR Codes and Public Digital Menus' },
  { id: 'customer-orders', number: 6, title: 'Customer Orders and Restaurant Fulfilment' },
  { id: 'payments', number: 7, title: 'Payments and Transactions' },
  { id: 'thermal-printing', number: 8, title: 'Thermal Printing and Hardware Compatibility' },
  { id: 'staff-accounts', number: 9, title: 'Staff Accounts and Permissions' },
  { id: 'intellectual-property', number: 10, title: 'Intellectual Property and MIT License' },
  { id: 'privacy-data', number: 11, title: 'Privacy and Data' },
  { id: 'availability', number: 12, title: 'Availability and Service Interruptions' },
  { id: 'suspension', number: 13, title: 'Account Suspension and Termination' },
  { id: 'disclaimer', number: 14, title: 'Disclaimer and Limitation of Liability' },
  { id: 'changes', number: 15, title: 'Changes to These Terms' },
  { id: 'governing-law', number: 16, title: 'Governing Law and Disputes' },
  { id: 'contact', number: 17, title: 'Contact Information' },
] as const;

export function TermsPage() {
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
          <FileText className="h-4 w-4" />
          Maja Menu Legal Document
        </div>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Terms of Service
        </h1>
        <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
          Please read these terms carefully before using Maja Menu. By creating an account or using
          our services, you agree to these terms.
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

      {/* Terms Content */}
      <article className="space-y-8 text-sm leading-relaxed text-slate-700">
        <section id="introduction" className="scroll-mt-24 space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">
            1. Introduction and Acceptance
          </h2>
          <p>
            Maja Menu is a free digital menu and restaurant management platform developed by{' '}
            <strong>Karthik Sulakhe</strong>.
          </p>
          <p>
            The platform provides digital QR menus, restaurant management tools, table ordering,
            thermal printing, analytics and related services.
          </p>
          <p>
            These Terms govern access to and use of the Maja Menu website, dashboard, public menus
            and associated services.
          </p>
          <p>
            By registering, accessing or using Maja Menu, you agree to these Terms. If you do not
            agree, please discontinue using the service.
          </p>
        </section>

        <section id="eligibility" className="scroll-mt-24 space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">
            2. Eligibility and Account Registration
          </h2>
          <p>
            Users must provide accurate and up-to-date information when creating an account.
          </p>
          <p>You are responsible for:</p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Maintaining the confidentiality of your login credentials.</li>
            <li>All activities performed through your account.</li>
            <li>Keeping your registered email address current.</li>
            <li>Informing us of suspected unauthorized access.</li>
          </ul>
          <p>
            Restaurant owners must have the necessary authority to manage the restaurant and
            publish its information. Do not create accounts using misleading identities or
            impersonate other businesses.
          </p>
        </section>

        <section id="free-service" className="scroll-mt-24 space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">
            3. Free Service and Fair Usage
          </h2>
          <p>Maja Menu&apos;s core hosted digital menu service is currently provided free of charge.</p>
          <p>There are:</p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>No mandatory monthly subscriptions.</li>
            <li>No mandatory customer-facing advertisements.</li>
            <li>No payment gateway commission charged by Maja Menu.</li>
            <li>No mandatory paid upgrade to publish a basic digital menu.</li>
          </ul>
          <p>
            However, free access does not mean unlimited infrastructure consumption. We reserve the
            right to apply reasonable fair-use restrictions to protect service availability and
            infrastructure. Examples include:
          </p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Excessive automated requests.</li>
            <li>Abusive image uploads.</li>
            <li>Unusual database consumption.</li>
            <li>Automated scraping.</li>
            <li>Spam or malicious activities.</li>
          </ul>
          <p>
            We may introduce optional paid services in the future. Any paid service must have its
            pricing and conditions clearly disclosed before purchase. We do not guarantee that
            every hosted feature will remain free indefinitely unless explicitly stated otherwise.
          </p>
        </section>

        <section id="restaurant-content" className="scroll-mt-24 space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">
            4. Restaurant Content and Responsibilities
          </h2>
          <p>
            Restaurant owners are solely responsible for the information they publish. This
            includes:
          </p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Restaurant name, address and contact details.</li>
            <li>Food item names and descriptions.</li>
            <li>Prices and applicable taxes.</li>
            <li>Food photographs and promotional material.</li>
            <li>Vegetarian and non-vegetarian classifications.</li>
            <li>Allergen and dietary information.</li>
            <li>Opening hours and serving schedules.</li>
            <li>Availability and sold-out status.</li>
          </ul>
          <p>
            Maja Menu does not independently verify the accuracy, safety, legality or completeness
            of restaurant menu information.
          </p>
          <p>
            Restaurant owners must ensure that published information complies with applicable food
            safety, consumer protection, advertising and other legal requirements. Do not upload
            copyrighted images, trademarks or other content without appropriate authorization.
          </p>
        </section>

        <section id="qr-codes" className="scroll-mt-24 space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">
            5. QR Codes and Public Digital Menus
          </h2>
          <p>
            Maja Menu allows restaurant owners to generate permanent QR codes linked to their
            published menus.
          </p>
          <p>Restaurant owners are responsible for:</p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Displaying QR codes appropriately.</li>
            <li>Keeping menu information accurate.</li>
            <li>Publishing and activating the correct menu.</li>
            <li>Pausing or revoking QR codes when required.</li>
          </ul>
          <p>
            QR codes may stop displaying menu content if the associated menu is unpublished,
            paused, outside its serving schedule, revoked or suspended. Maja Menu does not
            guarantee that every mobile device, camera or internet connection will successfully
            access a QR menu.
          </p>
        </section>

        <section id="customer-orders" className="scroll-mt-24 space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">
            6. Customer Orders and Restaurant Fulfilment
          </h2>
          <p>
            Where QR ordering is enabled, customers may submit orders through restaurant menus.
          </p>
          <p>Restaurant owners or authorized staff are responsible for:</p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Reviewing incoming orders.</li>
            <li>Accepting or rejecting orders.</li>
            <li>Preparing and fulfilling accepted orders.</li>
            <li>Updating order statuses.</li>
            <li>Communicating with customers when necessary.</li>
            <li>Handling complaints, refunds and order disputes.</li>
          </ul>
          <p>
            Submitting an order does not automatically guarantee acceptance or fulfilment. Orders
            may remain pending until approved by restaurant staff. Maja Menu acts as a software
            platform and is not the restaurant, food seller, delivery provider or fulfilment agent.
          </p>
        </section>

        <section id="payments" className="scroll-mt-24 space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">
            7. Payments and Transactions
          </h2>
          <p>
            Maja Menu currently supports payment arrangements such as Pay at Counter and Counter
            UPI.
          </p>
          <p>Maja Menu:</p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Does not directly collect customer payments.</li>
            <li>Does not operate as a payment processor.</li>
            <li>Does not hold restaurant funds.</li>
            <li>Does not guarantee successful UPI or cash transactions.</li>
            <li>Does not charge a commission on restaurant transactions.</li>
          </ul>
          <p>
            Customers make payments directly to the restaurant using the payment arrangements
            offered by that restaurant. Restaurants are responsible for payment verification,
            receipts, applicable taxes, refunds and transaction disputes.
          </p>
        </section>

        <section id="thermal-printing" className="scroll-mt-24 space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">
            8. Thermal Printing and Hardware Compatibility
          </h2>
          <p>
            Maja Menu supports supported browser/system printing and selected thermal printer
            connection methods, including USB, Bluetooth and LAN printing through compatible
            configurations.
          </p>
          <p>Printer functionality depends on:</p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Printer manufacturer and model.</li>
            <li>Browser compatibility.</li>
            <li>Operating system permissions.</li>
            <li>USB, Bluetooth or network configuration.</li>
            <li>Local print bridge availability where applicable.</li>
          </ul>
          <p>
            We do not guarantee compatibility with every printer or hardware configuration.
            Restaurant owners are responsible for testing their printer setup before relying on it
            for business operations. Maja Menu is not responsible for hardware damage, printing
            errors, missing tickets or losses resulting from unsupported hardware or incorrect
            configurations.
          </p>
        </section>

        <section id="staff-accounts" className="scroll-mt-24 space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">
            9. Staff Accounts and Permissions
          </h2>
          <p>Restaurant owners may invite staff members and assign available roles.</p>
          <p>Owners are responsible for:</p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Inviting authorized individuals.</li>
            <li>Assigning appropriate permissions.</li>
            <li>Reviewing staff access.</li>
            <li>Removing access when employment or authorization ends.</li>
          </ul>
          <p>
            Staff members must use the platform only within their assigned permissions. Attempting
            to bypass access controls, escalate permissions or access another restaurant&apos;s
            information is prohibited.
          </p>
        </section>

        <section id="intellectual-property" className="scroll-mt-24 space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">
            10. Intellectual Property and MIT License
          </h2>
          <p>
            The Maja Menu source code is distributed under the MIT License, subject to the
            applicable license terms. The MIT License permits use, copying, modification,
            distribution and sublicensing of the licensed software, subject to its conditions.
          </p>
          <p>Important distinctions:</p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>The MIT License applies to the licensed source code.</li>
            <li>
              Maja Menu&apos;s name, logo and branding are not automatically licensed for
              unrestricted commercial endorsement.
            </li>
            <li>
              Restaurant owners retain ownership of content they upload, subject to the rights of
              third parties.
            </li>
            <li>
              Users grant Maja Menu the limited permission necessary to host, display, process and
              provide their submitted content as part of the service.
            </li>
          </ul>
          <p>Nothing in these Terms transfers ownership of restaurant content to Maja Menu.</p>
        </section>

        <section id="privacy-data" className="scroll-mt-24 space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">11. Privacy and Data</h2>
          <p>
            Maja Menu processes information required to provide its services, including account
            information, restaurant details, menus, staff records and order information.
          </p>
          <p>
            Information may be processed through Firebase and other infrastructure providers used
            to operate the platform. We aim to collect only information reasonably necessary for
            service operation.
          </p>
          <p>Please refer to our Privacy Policy for detailed information about:</p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Information collected.</li>
            <li>How information is used.</li>
            <li>Data storage and processing.</li>
            <li>Third-party service providers.</li>
            <li>Data retention.</li>
            <li>Account and data deletion requests.</li>
            <li>Applicable privacy rights.</li>
          </ul>
          <p>
            Read our full{' '}
            <Link to="/privacy" className="font-semibold text-brand-600 hover:underline">
              Privacy Policy
            </Link>
            .
          </p>
        </section>

        <section id="availability" className="scroll-mt-24 space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">
            12. Availability and Service Interruptions
          </h2>
          <p>
            Maja Menu is provided on an &ldquo;as available&rdquo; basis. We aim to maintain
            reliable service but cannot guarantee uninterrupted availability.
          </p>
          <p>Temporary interruptions may occur due to:</p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Firebase or infrastructure outages.</li>
            <li>Maintenance and software updates.</li>
            <li>Network failures.</li>
            <li>Browser or device incompatibility.</li>
            <li>Security incidents.</li>
            <li>Third-party service disruptions.</li>
          </ul>
          <p>
            We may modify, suspend or discontinue individual features when reasonably necessary.
          </p>
        </section>

        <section id="suspension" className="scroll-mt-24 space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">
            13. Account Suspension and Termination
          </h2>
          <p>We may restrict, suspend or terminate accounts that:</p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Violate these Terms.</li>
            <li>Engage in fraudulent or abusive activities.</li>
            <li>Upload unlawful or harmful content.</li>
            <li>Attempt unauthorized access.</li>
            <li>Abuse infrastructure or service resources.</li>
            <li>Create security risks for other users.</li>
          </ul>
          <p>
            Where reasonably practical, users may be notified and given an opportunity to address
            the issue. Users may discontinue using the platform and request account deletion
            through the published support contact. Data deletion and retention will be handled
            according to the{' '}
            <Link to="/privacy" className="font-semibold text-brand-600 hover:underline">
              Privacy Policy
            </Link>{' '}
            and applicable legal requirements.
          </p>
        </section>

        <section id="disclaimer" className="scroll-mt-24 space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">
            14. Disclaimer and Limitation of Liability
          </h2>
          <p>
            To the extent permitted by applicable law, Maja Menu is provided without warranties of
            uninterrupted availability, error-free operation or universal hardware compatibility.
          </p>
          <p>Maja Menu is a software service and does not guarantee:</p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Restaurant sales or business growth.</li>
            <li>Customer visits or order volumes.</li>
            <li>Successful fulfilment of restaurant orders.</li>
            <li>Accuracy of restaurant-provided content.</li>
            <li>Compatibility with all devices and printers.</li>
          </ul>
          <p>
            To the extent permitted by law, Maja Menu and its creator shall not be liable for
            indirect, incidental or consequential losses arising from the use or inability to use
            the service. Nothing in these Terms excludes liability that cannot legally be excluded
            under applicable law.
          </p>
        </section>

        <section id="changes" className="scroll-mt-24 space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">
            15. Changes to These Terms
          </h2>
          <p>
            We may update these Terms when features, services, infrastructure or legal requirements
            change. The latest version will be published at{' '}
            <a
              href="https://majamenu.web.app/terms"
              className="font-medium text-brand-600 hover:underline"
            >
              https://majamenu.web.app/terms
            </a>
            , with the updated date displayed at the top of the document.
          </p>
          <p>
            For material changes, we will take reasonable steps to notify affected users where
            appropriate.
          </p>
        </section>

        <section id="governing-law" className="scroll-mt-24 space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">
            16. Governing Law and Disputes
          </h2>
          <p>
            These Terms shall be governed by the laws of India. Disputes shall be subject to the
            jurisdiction of competent courts in Karnataka, India, subject to applicable law.
          </p>
          <p>We encourage users to contact us first to attempt an amicable resolution.</p>
        </section>

        <section id="contact" className="scroll-mt-24 space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900">
            17. Contact Information
          </h2>
          <p>For questions, concerns, support requests or legal notices relating to these Terms:</p>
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
                  href="mailto:projects.karthiksulakhe@gmail.com"
                  className="font-medium text-brand-600 hover:underline"
                >
                  projects.karthiksulakhe@gmail.com
                </a>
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
      </article>
    </div>
  );
}
