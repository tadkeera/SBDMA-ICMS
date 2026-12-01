import React from 'react';
import { PortalShell } from '@/ui/components/PortalShell';

export default function EmployeesPortalPage(): React.ReactElement {
  return (
    <PortalShell
      portalBadge="بوابة الموظفين والرقابة — /employees"
      titleAr="منظومة الرقابة والتفتيش والمختبر والمنافذ"
      subtitleAr="إدارة الشحنات، قرارات الإفراج على مستوى التشغيلة، التحريز والأختام، المختبر، والتفتيش الميداني (GSP/CAPA)"
    >
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
        <div style={{ padding: 20, border: '1px solid #cbd5e1', borderRadius: 10 }}>
          <h3>المنافذ والإفراج الجمركي</h3>
          <p>فحص الشحنات وحساب الصلاحية المتبقية وإصدار قرارات الإفراج المؤقت/النهائي/الرفض.</p>
        </div>
        <div style={{ padding: 20, border: '1px solid #cbd5e1', borderRadius: 10 }}>
          <h3>التحريز وسحب العينات والمختبر</h3>
          <p>إدارة الأختام، عينات المختبر، وطلبات فك التحريز المحمية بـ Hard-Lock وMaker-Checker.</p>
        </div>
        <div style={{ padding: 20, border: '1px solid #cbd5e1', borderRadius: 10 }}>
          <h3>التفتيش الميداني وCAPA والإنفاذ</h3>
          <p>تقييم المستودعات الموزون، متابعة إشعارات CAPA، وإدارة المخالفات والحظر الإداري.</p>
        </div>
      </div>
    </PortalShell>
  );
}
