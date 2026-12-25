export function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-14 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-slate-900">Privacy Policy</h1>
      <p className="text-sm text-slate-500">Draft placeholder — customize before public launch.</p>
      <div className="space-y-4 text-sm leading-relaxed text-slate-700">
        <p>
          <strong>Customer privacy:</strong> Customers browsing public menus via QR codes do not need
          accounts or apps. MenuMedia does not collect raw IP addresses or personal customer profiles.
          Menu views are recorded as aggregate counts with date keys only.
        </p>
        <p>
          <strong>Restaurant owner accounts:</strong> When you register, we store your display name,
          email address, unique Registration ID, and the restaurant/menu data you publish using
          Firebase Authentication, Cloud Firestore, and Firebase Storage.
        </p>
        <p>
          <strong>Data control:</strong> Owners can edit or delete menus, categories, dishes, and
          images at any time. To request full account deletion, contact the platform administrator
          or your self-hosted instance operator.
        </p>
      </div>
    </div>
  );
}
