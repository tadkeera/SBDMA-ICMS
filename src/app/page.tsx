import React from 'react';
import Link from 'next/link';
import { PortalShell } from '@/ui/components/PortalShell';

export default function HomePage(): React.ReactElement {
  const portals = [
    { href: '/control', title: 'بوابة الإدارة التقنية (/control)', desc: 'الإعدادات المركزية، السجلات، التكاملات، والنسخ الاحتياطي.' },
    { href: '/employees', title: 'بوابة الموظفين والرقابة (/employees)', desc: 'المنافذ، التحريز، المختبر، التفتيش الميداني، والإنفاذ.' },
    { href: '/company', title: 'بوابة الشركات المستوردة (/company)', desc: 'الشحنات، المستندات، طلبات النقل، ومتابعة CAPA.' },
    { href: '/branches', title: 'بوابة الفروع ونقاط التفتيش (/branches)', desc: 'التحقق من تصاريح النقل QR وتأكيد المرور والوصول.' },
  ];

  return (
    <PortalShell
      portalBadge="SBDMA-ICMS V3.0"
      titleAr="نظام الرقابة والإدارة الدوائية (SBDMA-ICMS)"
      subtitleAr="الهيئة العليا للأدوية والمستلزمات الطبية — عدن، الجمهورية اليمنية | تشغيل محلي مستقل دون إنترنت"
    >
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
        {portals.map((p) => (
          <Link
            key={p.href}
            href={p.href}
            style={{
              display: 'block',
              padding: 20,
              border: '1px solid #cbd5e1',
              borderRadius: 10,
              textDecoration: 'none',
              color: 'inherit',
            }}
          >
            <h2 style={{ margin: '0 0 8px', fontSize: 17, color: '#0f766e' }}>{p.title}</h2>
            <p style={{ margin: 0, fontSize: 14 }}>{p.desc}</p>
          </Link>
        ))}
      </div>
    </PortalShell>
  );
}
