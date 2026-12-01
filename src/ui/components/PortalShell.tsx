'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ConfigProvider } from 'antd';
import { buildAntdTheme, type ThemeMode } from '@/ui/theme/theme-tokens';

interface PortalShellProps {
  titleAr: string;
  subtitleAr: string;
  portalBadge: string;
  children: React.ReactNode;
}

export function PortalShell({
  titleAr,
  subtitleAr,
  portalBadge,
  children,
}: PortalShellProps): React.ReactElement {
  const [themeMode, setThemeMode] = useState<ThemeMode>('light');

  return (
    <ConfigProvider direction="rtl" theme={buildAntdTheme(themeMode)}>
      <div
        style={{
          background: themeMode === 'dark' ? '#0f172a' : '#f8fafc',
          color: themeMode === 'dark' ? '#f8fafc' : '#0f172a',
          minHeight: 'calc(100vh - 48px)',
        }}
      >
        <header
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            padding: '16px 24px',
            borderBottom: '1px solid #cbd5e1',
            background: themeMode === 'dark' ? '#1e293b' : '#ffffff',
          }}
        >
          <div>
            <span
              style={{
                display: 'inline-block',
                padding: '2px 10px',
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 700,
                background: '#0f766e',
                color: '#ffffff',
                marginBottom: 6,
              }}
            >
              {portalBadge}
            </span>
            <h1 style={{ margin: 0, fontSize: 20 }}>{titleAr}</h1>
            <p style={{ margin: '4px 0 0', fontSize: 13, opacity: 0.8 }}>{subtitleAr}</p>
          </div>

          <nav aria-label="Portal Navigation" style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <Link href="/">الرئيسية</Link>
            <Link href="/login">تسجيل الدخول</Link>
            <Link href="/control">الإدارة التقنية</Link>
            <Link href="/employees">الموظفون والرقابة</Link>
            <Link href="/company">الشركات</Link>
            <Link href="/branches">الفروع</Link>
            <select
              aria-label="اختيار مظهر الواجهة"
              value={themeMode}
              onChange={(e) => setThemeMode(e.target.value as ThemeMode)}
              style={{ padding: '4px 8px', borderRadius: 6 }}
            >
              <option value="light">فاتح (Light)</option>
              <option value="dark">داكن (Dark)</option>
              <option value="high-contrast">تباين عالٍ (WCAG HC)</option>
            </select>
          </nav>
        </header>

        <div style={{ maxWidth: 1200, margin: '0 auto', padding: 24 }}>{children}</div>
      </div>
    </ConfigProvider>
  );
}
