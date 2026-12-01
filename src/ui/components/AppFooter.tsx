import React from 'react';

export function AppFooter(): React.ReactElement {
  return (
    <footer
      style={{
        padding: '12px 24px',
        textAlign: 'center',
        fontSize: '13px',
        color: '#64748b',
        borderTop: '1px solid #e2e8f0',
      }}
    >
      <span>الهيئة العليا للأدوية والمستلزمات الطبية (SBDMA) — عدن، الجمهورية اليمنية</span>
      {' | '}
      <span>
        تطوير:{' '}
        <a
          href="https://ebda3-k.com"
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: '#0f766e', textDecoration: 'none', fontWeight: 600 }}
        >
          إبداع للاستضافة
        </a>
      </span>
    </footer>
  );
}
