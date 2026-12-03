'use client';

import { AuthProvider } from '@/components/AuthGate';

/**
 * WHY: Admin layout wraps all /admin/* pages with MSAL SSO.
 * Same pattern as /reports layout — fixed overlay to cover the
 * public site Header/Footer from the root layout.
 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <div className="fixed inset-0 z-40 bg-[#f8fafc] overflow-auto">
        {children}
      </div>
    </AuthProvider>
  );
}
