import React from 'react';
import { PortalShell } from '@/ui/components/PortalShell';

export default function CompanyPortalPage(): React.ReactElement {
  return (
    <PortalShell
      portalBadge="بوابة الشركات المستوردة — /company"
      titleAr="بوابة الشركات المستوردة والمستودعات"
      subtitleAr="معزولة بالكامل بنطاق الشركة (company_id) — الشحنات، المستندات، طلبات النقل، ومتابعة CAPA"
    >
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
        <div style={{ padding: 20, border: '1px solid #cbd5e1', borderRadius: 10 }}>
          <h3>الشحنات والمستندات</h3>
          <p>رفع شهادات التحليل (CoA) ومستندات الاستيراد مع فحص Magic Bytes وحفظ المسودات تلقائياً.</p>
        </div>
        <div style={{ padding: 20, border: '1px solid #cbd5e1', borderRadius: 10 }}>
          <h3>طلبات النقل بين المحافظات</h3>
          <p>تقديم طلبات النقل من الرصيد المفرج عنه نهائياً مع التحقق الفوري من دفتر أستاذ التشغيلات.</p>
        </div>
        <div style={{ padding: 20, border: '1px solid #cbd5e1', borderRadius: 10 }}>
          <h3>إشعارات CAPA والامتثال</h3>
          <p>استعراض ملاحظات التفتيش وتقديم ردود وأدلة المعالجة التصحيحية قبل الموعد النهائي.</p>
        </div>
      </div>
    </PortalShell>
  );
}
