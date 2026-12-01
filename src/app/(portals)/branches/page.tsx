import React from 'react';
import { PortalShell } from '@/ui/components/PortalShell';

export default function BranchesPortalPage(): React.ReactElement {
  return (
    <PortalShell
      portalBadge="بوابة الفروع ونقاط التفتيش — /branches"
      titleAr="بوابة فروع الهيئة ونقاط التفتيش الميدانية"
      subtitleAr="مسح والتحقق الفوري من تصاريح النقل الإلكترونية (QR HMAC-SHA256) وتأكيد المرور والوصول"
    >
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
        <div style={{ padding: 20, border: '1px solid #cbd5e1', borderRadius: 10 }}>
          <h3>مسح والتحقق من رمز QR</h3>
          <p>تحقق فوري من توقيع التصريح وحالته (سارٍ، منتهٍ، ملغى) مع دعم تدوير المفاتيح (Key Versioning).</p>
        </div>
        <div style={{ padding: 20, border: '1px solid #cbd5e1', borderRadius: 10 }}>
          <h3>تأكيد المرور والوصول والضبط</h3>
          <p>توثيق مرور الشاحنات عبر نقاط التفتيش وتسجيل محاضر الضبط عند وجود أي مخالفة.</p>
        </div>
      </div>
    </PortalShell>
  );
}
