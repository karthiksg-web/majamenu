import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';

const included = [
  'Restaurant registration & unique Registration ID',
  'Multiple menus (Breakfast, Lunch, Dinner, Specials)',
  'Unlimited categories & dishes (fair-use)',
  'Permanent QR codes with PNG & PDF downloads',
  'Draft, Published, Active & Inactive lifecycle',
  'Timezone-aware serving schedules',
  '6 curated mobile menu themes',
  'Basic privacy-conscious menu view analytics',
  'Zero ads inside customer-facing menus',
];

export function PricingPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="text-center">
        <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">
          Free core digital menus for every food business
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-slate-600">
          Maja Menu is released under the MIT License so developers can collaborate freely and
          local food businesses can run permanent QR menus without paying monthly fees.
        </p>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <Card className="border-2 border-brand-600">
          <CardContent className="space-y-5 pt-6">
            <div>
              <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
                Core Platform
              </span>
              <h2 className="mt-3 text-3xl font-extrabold text-slate-900">
                ₹0 <span className="text-base font-medium text-slate-500">/ forever</span>
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Everything needed to publish and manage live QR menus.
              </p>
            </div>
            <ul className="space-y-2.5 text-sm text-slate-700">
              {included.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <Link to="/signup" className="block">
              <Button className="w-full" size="lg">
                Start Free Now
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-4 pt-6">
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
              Fair-Use Guidelines
            </span>
            <h2 className="text-xl font-bold text-slate-900">Keeping hosting sustainable</h2>
            <p className="text-sm text-slate-600">
              “Free to use” does not mean unlimited cloud infrastructure. To keep the shared
              platform fast and reliable for everyone:
            </p>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>• Image uploads are limited to 5 MB (JPG, PNG, WebP, AVIF).</li>
              <li>• Automated scraping or spam accounts may be suspended.</li>
              <li>• You can also self-host the entire MIT-licensed app on your own Firebase project.</li>
              <li>• Future optional add-ons (custom domains, white-label themes) will never lock core menus.</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
