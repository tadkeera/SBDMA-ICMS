'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ConfigProvider } from 'antd';
import { buildAntdTheme, ENTERPRISE_PALETTE, type ThemeMode } from '@/ui/theme/theme-tokens';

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
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const isDark = themeMode === 'dark';

  return (
    <ConfigProvider direction="rtl" theme={buildAntdTheme(themeMode)}>
      <div
        style={{
          background: isDark ? '#0f172a' : ENTERPRISE_PALETTE.bgLight,
          color: isDark ? '#f8fafc' : ENTERPRISE_PALETTE.textDark,
          minHeight: 'calc(100vh - 48px)',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Enterprise Navy Top Header Bar */}
        <header
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            padding: '12px 24px',
            background: `linear-gradient(90deg, ${ENTERPRISE_PALETTE.primaryNavy} 0%, ${ENTERPRISE_PALETTE.primaryNavyLight} 100%)`,
            color: '#ffffff',
            boxShadow: '0 2px 8px rgba(15, 23, 42, 0.18)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <button
              type="button"
              aria-label="طي أو توسيع القائمة الجانبية"
              onClick={() => setSidebarCollapsed((c) => !c)}
              style={{
                background: 'rgba(255,255,255,0.14)',
                color: '#ffffff',
                border: '1px solid rgba(255,255,255,0.25)',
                borderRadius: 6,
                padding: '6px 10px',
                cursor: 'pointer',
                fontWeight: 700,
              }}
            >
              ☰
            </button>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <strong style={{ fontSize: 17 }}>SBDMA-ICMS — {titleAr}</strong>
                <span
                  style={{
                    padding: '2px 8px',
                    borderRadius: 999,
                    fontSize: 11,
                    background: 'rgba(255,255,255,0.2)',
                  }}
                >
                  {portalBadge}
                </span>
              </div>
              <div style={{ fontSize: 12, opacity: 0.85 }}>{subtitleAr}</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <select
              aria-label="اختيار مظهر الواجهة"
              value={themeMode}
              onChange={(e) => setThemeMode(e.target.value as ThemeMode)}
              style={{
                padding: '5px 10px',
                borderRadius: 6,
                border: '1px solid rgba(255,255,255,0.3)',
                background: 'rgba(15,23,42,0.35)',
                color: '#ffffff',
              }}
            >
              <option value="light" style={{ color: '#0f172a' }}>فاتح (Light)</option>
              <option value="dark" style={{ color: '#0f172a' }}>داكن (Dark)</option>
              <option value="high-contrast" style={{ color: '#0f172a' }}>تباين عالٍ (WCAG)</option>
            </select>
            <Link
              href="/login"
              style={{
                padding: '6px 12px',
                borderRadius: 6,
                background: 'rgba(255,255,255,0.16)',
                color: '#ffffff',
                textDecoration: 'none',
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              تسجيل الدخول
            </Link>
          </div>
        </header>

        {/* Enterprise Body: Collapsible Sidebar + Wide Workspace */}
        <div style={{ display: 'flex', flex: 1 }}>
          <aside
            aria-label="القائمة الجانبية للبوابات"
            style={{
              width: sidebarCollapsed ? 68 : 230,
              transition: 'width 0.2s ease',
              background: isDark ? '#1e293b' : '#ffffff',
              borderLeft: `1px solid ${isDark ? '#334155' : ENTERPRISE_PALETTE.borderLight}`,
              padding: '16px 10px',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            {[
              { href: '/', label: 'الرئيسية', icon: '🏛️' },
              { href: '/control', label: 'الإدارة المركزية', icon: '🛡️' },
              { href: '/employees', label: 'الموظفون والتفتيش', icon: '📋' },
              { href: '/company', label: 'بوابة الشركات', icon: '🏢' },
              { href: '/branches', label: 'الفروع ونقاط التفتيش', icon: '🚚' },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '10px 12px',
                  borderRadius: 8,
                  textDecoration: 'none',
                  color: 'inherit',
                  fontWeight: 600,
                  fontSize: 14,
                }}
              >
                <span>{item.icon}</span>
                {!sidebarCollapsed && <span>{item.label}</span>}
              </Link>
            ))}
          </aside>

          <div style={{ flex: 1, padding: 20, maxWidth: 1440, margin: '0 auto', width: '100%' }}>
            {children}
          </div>
        </div>
      </div>
    </ConfigProvider>
  );
}
