import React from 'react';
import { PortalShell } from '@/ui/components/PortalShell';

export default function ControlPortalPage(): React.ReactElement {
  return (
    <PortalShell
      portalBadge="بوابة الإدارة التقنية — /control"
      titleAr="لوحة التحكم التقنية وإدارة النظام"
      subtitleAr="الإعدادات المركزية، النسخ الاحتياطي، التكاملات، ومراقبة السجلات (محظور من القرارات الرقابية — TC-16)"
    >
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
        <div style={{ padding: 20, border: '1px solid #cbd5e1', borderRadius: 10 }}>
          <h3>الإعدادات المركزية (core.system_settings)</h3>
          <p>إدارة الحد الأدنى للصلاحية، مهل CAPA، سياسات الجلسات، وأعلام الميزات (Feature Flags).</p>
        </div>
        <div style={{ padding: 20, border: '1px solid #cbd5e1', borderRadius: 10 }}>
          <h3>مراقبة السجلات وسلامة التدقيق</h3>
          <p>التحقق من سلسلة التجزئة (Hash Chaining) عبر /api/v1/audit/verify ومراقبة السجلات الأمنية.</p>
        </div>
        <div style={{ padding: 20, border: '1px solid #cbd5e1', borderRadius: 10 }}>
          <h3>التكاملات وطابور المهام (DLQ)</h3>
          <p>اختبار اتصال المزودين (healthCheck)، إعادة تشغيل المهام الفاشلة، وإدارة النسخ الاحتياطي.</p>
        </div>
      </div>
    </PortalShell>
  );
}
