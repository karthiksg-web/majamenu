import { Link } from 'react-router-dom';
import {
  CalendarClock,
  Check,
  FileDown,
  Palette,
  QrCode,
  Shield,
  Smartphone,
  Users,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

const groups = [
  {
    icon: QrCode,
    title: 'Permanent QR Management',
    points: [
      'Stable `/qr/:code` routes decoupled from menu names',
      'Optional center restaurant logo with high error correction',
      'Download PNG or print-ready PDF directly from the dashboard',
      'Deactivating a menu never breaks printed QR codes',
    ],
  },
  {
    icon: CalendarClock,
    title: 'Separate Publish, Active & Schedule States',
    points: [
      'Draft menus stay private until explicitly published',
      'Independent Active/Inactive switches per menu',
      'Timezone-aware schedules including overnight windows',
      'Manual deactivation always overrides any schedule',
    ],
  },
  {
    icon: Palette,
    title: 'Themes & Brand Identity',
    points: [
      '6 curated themes: Classic, Minimal, Premium, Café, Dark, Traditional',
      'Custom primary & background color controls',
      'List or grid dish layouts with logo & cover uploads',
      'Consistent INR currency formatting (multi-currency ready)',
    ],
  },
  {
    icon: Users,
    title: 'Multi-Platform Architecture',
    points: [
      'Public marketing site + Superadmin console (`/admin`)',
      'Installable Owner Dashboard PWA (`/app`)',
      'Scaffolded Staff Sub-Platform (`/staff`) with role model',
      'Fast, zero-install mobile customer menus (`/r/:slug/:menu`)',
    ],
  },
  {
    icon: FileDown,
    title: 'Dish & Category Controls',
    points: [
      'Drag-and-drop category and item reordering',
      'Safe delete dialog: move or delete dishes explicitly',
      'Veg, Non-Veg, Egg, Vegan badges + Bestseller/Spicy tags',
      'Instant sold-out toggle without deleting items',
    ],
  },
  {
    icon: Shield,
    title: 'Security & Privacy First',
    points: [
      'Firebase Auth with unique Registration ID & email login',
      'Strict Firestore Security Rules enforcing tenant isolation',
      'No raw IP addresses or invasive customer tracking',
      'Zero ads inside customer-facing menus',
    ],
  },
];

export function FeaturesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <span className="text-xs font-semibold uppercase tracking-wider text-brand-600">
          Platform Features
        </span>
        <h1 className="mt-2 text-3xl font-extrabold text-slate-900 sm:text-4xl">
          Built for real-world kitchens, cafés, and hotels
        </h1>
        <p className="mt-3 text-slate-600">
          Every feature focuses on speed, clarity, and keeping your printed QR codes working reliably.
        </p>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {groups.map((g) => {
          const Icon = g.icon;
          return (
            <Card key={g.title}>
              <CardContent className="space-y-4 pt-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="text-lg font-semibold text-slate-900">{g.title}</h2>
                <ul className="space-y-2 text-sm text-slate-600">
                  {g.points.map((p) => (
                    <li key={p} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand-200 bg-brand-50 p-6">
        <div className="flex items-center gap-3">
          <Smartphone className="h-8 w-8 text-brand-600" />
          <div>
            <h3 className="font-semibold text-slate-900">Installable on Mobile &amp; Desktop</h3>
            <p className="text-sm text-slate-600">Add Maja Menu to your home screen as a fast Progressive Web App.</p>
          </div>
        </div>
        <Link to="/signup">
          <Button>Start Free</Button>
        </Link>
      </div>
    </div>
  );
}
