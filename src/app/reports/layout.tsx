'use client';

import { AuthProvider } from '@/components/AuthGate';

/**
 * WHY: Reports layout wraps all /reports/* pages with MSAL SSO.
 * Uses fixed positioning to overlay the public site Header/Footer
 * since root layout always renders them and we can't skip it in App Router.
 */
export default function ReportsLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <div className="fixed inset-0 z-40 bg-[#f8fafc] overflow-auto">
        {children}
      </div>
    </AuthProvider>
  );
}
