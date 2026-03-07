import Link from 'next/link';
import { LayoutDashboard } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center py-32 gap-4">
      <p className="text-5xl font-bold text-gray-200">404</p>
      <h2 className="text-base font-semibold text-gray-700">Page not found</h2>
      <Link
        href="/"
        className="flex items-center gap-2 text-sm text-indigo-600 hover:text-indigo-700 font-medium"
      >
        <LayoutDashboard className="w-4 h-4" />
        Back to Dashboard
      </Link>
    </div>
  );
}
