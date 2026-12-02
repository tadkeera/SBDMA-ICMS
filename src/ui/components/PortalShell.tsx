'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import React, { useState } from 'react';
import { ENTERPRISE_PALETTE } from '../theme/theme-tokens';

interface PortalShellProps {
  titleAr: string;
  subtitleAr: string;
  portalBadge: string;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: '/employees', label: 'الرئيسية ولوحة التحكم', icon: '🏠' },
  { href: '/employees/ports-clearance', label: 'المنافذ والإفراج الجمركي', icon: '🚢' },
  { href: '/company', label: 'بوابة الشركات المستوردة', icon: '🏢' },
  { href: '/branches', label: 'الفروع ونقاط التفتيش', icon: '📍' },
  { href: '/control', label: 'الإعدادات والصلاحيات', icon: '⚙️' },
  { href: '/login', label: 'تسجيل الدخول', icon: '🔐' },
];

function PortalSidebar({ pathname }: { pathname: string }): React.ReactElement {
  return (
    <aside
      style={{
        width: 245,
        background: ENTERPRISE_PALETTE.primaryNavy,
        color: '#ffffff',
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0,
        paddingTop: 24,
      }}
    >
      <div style={{ padding: '0 20px 24px', textAlign: 'center' }}>
        <div style={{ fontSize: 22, fontWeight: 900, letterSpacing: 1 }}>SBDMA</div>
        <div style={{ fontSize: 12, color: '#dbeafe', marginTop: 4 }}>نظام الرقابة الدوائية والمنافذ</div>
      </div>

      <nav style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1, paddingRight: 14 }}>
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '12px 16px',
                borderRadius: isActive ? '0 26px 26px 0' : '12px',
                textDecoration: 'none',
                fontSize: 14,
                fontWeight: isActive ? 700 : 500,
                background: isActive ? ENTERPRISE_PALETTE.bgLight : 'transparent',
                color: isActive ? ENTERPRISE_PALETTE.primaryNavy : '#eef2ff',
                transition: 'background 0.2s',
              }}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

export function PortalShell({
  titleAr,
  subtitleAr,
  portalBadge,
  children,
}: PortalShellProps): React.ReactElement {
  const [isDark, setIsDark] = useState(false);
  const pathname = usePathname();

  return (
    <div
      dir="rtl"
      style={{
        minHeight: '100vh',
        display: 'flex',
        background: ENTERPRISE_PALETTE.primaryNavy,
        padding: '14px 0 14px 14px',
        fontFamily: 'system-ui, -apple-system, "Segoe UI", Tahoma, Arial, sans-serif',
      }}
    >
      <PortalSidebar pathname={pathname} />

      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          minWidth: 0,
          background: isDark ? '#0f172a' : ENTERPRISE_PALETTE.bgLight,
          color: isDark ? '#f8fafc' : ENTERPRISE_PALETTE.textDark,
          borderRadius: 28,
          overflow: 'hidden',
          boxShadow: '0 10px 30px rgba(15, 23, 42, 0.18)',
        }}
      >
        <header
          style={{
            padding: '16px 28px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 16,
            flexWrap: 'wrap',
            background: isDark ? '#1e293b' : '#ffffff',
            borderBottom: `1px solid ${isDark ? '#334155' : '#e2e8f0'}`,
          }}
        >
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: ENTERPRISE_PALETTE.primaryNavy }}>{portalBadge}</div>
            <h1 style={{ margin: '2px 0 0', fontSize: 20, fontWeight: 800 }}>{titleAr}</h1>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: ENTERPRISE_PALETTE.textMuted }}>{subtitleAr}</p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <input
              type="search"
              placeholder="بحث في الشحنات والأذونات..."
              style={{
                padding: '8px 16px',
                borderRadius: 999,
                border: '1px solid #e2e8f0',
                background: '#f8fafc',
                fontSize: 13,
                minWidth: 220,
              }}
            />
            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              style={{
                padding: '6px 14px',
                borderRadius: 999,
                border: '1px solid #cbd5e1',
                background: '#ffffff',
                color: ENTERPRISE_PALETTE.primaryNavy,
                fontWeight: 600,
                cursor: 'pointer',
                fontSize: 12,
              }}
            >
              {isDark ? 'الوضع النهاري' : 'الوضع الليلي'}
            </button>
          </div>
        </header>

        <main style={{ flex: 1, padding: '24px 28px', width: '100%' }}>{children}</main>

        <footer
          style={{
            padding: '12px 28px',
            borderTop: `1px solid ${isDark ? '#334155' : '#e2e8f0'}`,
            textAlign: 'center',
            fontSize: 13,
            color: ENTERPRISE_PALETTE.textMuted,
            background: isDark ? '#1e293b' : '#ffffff',
          }}
        >
          تطوير:{' '}
          <a
            href="https://ebda3-k.com"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: ENTERPRISE_PALETTE.primaryNavy, fontWeight: 700, textDecoration: 'none' }}
          >
            إبداع للاستضافة
          </a>
        </footer>
      </div>
    </div>
  );
}
