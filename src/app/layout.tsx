import React from 'react';
import type { Metadata } from 'next';
import { AppFooter } from '@/ui/components/AppFooter';

export const metadata: Metadata = {
  title: 'نظام الرقابة والإدارة الدوائية | SBDMA-ICMS',
  description: 'الهيئة العليا للأدوية والمستلزمات الطبية — عدن، الجمهورية اليمنية',
};

export default function RootLayout({ children }: { children: React.ReactNode }): React.ReactElement {
  return (
    <html lang="ar" dir="rtl">
      <body style={{ margin: 0, fontFamily: 'system-ui, -apple-system, sans-serif', background: '#f8fafc' }}>
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
          <main style={{ flex: 1 }}>{children}</main>
          <AppFooter />
        </div>
      </body>
    </html>
  );
}
