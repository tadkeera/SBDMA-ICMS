'use client';

import React, { useState } from 'react';
import { PortalShell } from '@/ui/components/PortalShell';

export default function ControlPortalPage(): React.ReactElement {
  const [auditStatus, setAuditStatus] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const handleVerifyAudit = async (): Promise<void> => {
    setChecking(true);
    setAuditStatus(null);
    try {
      const res = await fetch('/api/v1/audit/verify');
      const json = (await res.json()) as { data?: { valid: boolean; checkedCount: number }; message_ar?: string };
      if (!res.ok) {
        setAuditStatus(json.message_ar ?? 'يتطلب تسجيل الدخول بصلاحية audit.logs.view');
      } else if (json.data) {
        setAuditStatus(
          json.data.valid
            ? `سلسلة التدقيق سليمة (${json.data.checkedCount} سجل تم فحصه)`
            : 'تحذير: تم اكتشاف عبث في سلسلة التدقيق!',
        );
      }
    } catch {
      setAuditStatus('تعذر الاتصال بالخادم للتحقق من سلسلة التدقيق');
    } finally {
      setChecking(false);
    }
  };

  return (
    <PortalShell
      portalBadge="بوابة الإدارة التقنية — /control"
      titleAr="لوحة التحكم التقنية وإدارة النظام"
      subtitleAr="الإعدادات المركزية، النسخ الاحتياطي، التكاملات، ومراقبة السجلات (محظور من القرارات الرقابية — TC-16)"
    >
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
        <div style={{ padding: 20, border: '1px solid #cbd5e1', borderRadius: 10 }}>
          <h3>فحص سلامة سجل التدقيق (TC-17)</h3>
          <p>التحقق الفوري من سلسلة التجزئة (Hash Chaining) عبر <code>GET /api/v1/audit/verify</code>.</p>
          <button
            type="button"
            disabled={checking}
            onClick={handleVerifyAudit}
            style={{ padding: '10px 16px', background: '#0f766e', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }}
          >
            {checking ? 'جاري الفحص...' : 'تشغيل فحص سلسلة التدقيق'}
          </button>
          {auditStatus && <p style={{ marginTop: 12, fontWeight: 600 }}>{auditStatus}</p>}
        </div>

        <div style={{ padding: 20, border: '1px solid #cbd5e1', borderRadius: 10 }}>
          <h3>الإعدادات المركزية (core.system_settings)</h3>
          <p>متصلة بـ <code>GET / PUT /api/v1/settings</code> مع إبطال فوري للـ Cache وتدقيق تلقائي.</p>
        </div>

        <div style={{ padding: 20, border: '1px solid #cbd5e1', borderRadius: 10 }}>
          <h3>النسخ الاحتياطي وطابور المهام (DLQ)</h3>
          <p>إدارة النسخ الاحتياطي المشفر (AES-256-GCM) وإعادة تشغيل المهام الفاشلة.</p>
        </div>
      </div>
    </PortalShell>
  );
}
