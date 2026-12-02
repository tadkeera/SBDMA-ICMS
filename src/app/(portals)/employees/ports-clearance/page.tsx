'use client';

import React, { useState } from 'react';
import { PortalShell } from '@/ui/components/PortalShell';
import { useIdempotentSubmit } from '@/ui/hooks/useIdempotentMutation';
import { ENTERPRISE_PALETTE } from '@/ui/theme/theme-tokens';

export default function PortsClearancePage(): React.ReactElement {
  const [importPermitNumber, setImportPermitNumber] = useState('');
  const [physicalRefNumber, setPhysicalRefNumber] = useState('');
  const [companyId, setCompanyId] = useState('1');
  const [documentCount, setDocumentCount] = useState('4');
  const [receivingStatus, setReceivingStatus] = useState('RECEIVED');
  const { submitting, error, data, submit } = useIdempotentSubmit<{ data: { id: string; importPermitNumber: string } }>();

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    const today = new Date().toISOString().slice(0, 10);
    await submit('/api/v1/ports-clearance/receipts', {
      importPermitNumber,
      permitIssueDate: today,
      permitExpiryDate: '2027-12-31',
      companyId: Number(companyId),
      physicalRefNumber,
      deliveringDepartment: 'إدارة الاستيراد والتموين',
      receivedDate: today,
      documentCount: Number(documentCount),
      documentCategories: ['IMPORT_PERMIT', 'INVOICE', 'PACKING_LIST', 'COA'],
      documentCondition: 'INTACT',
      receivingStatus,
    });
  };

  return (
    <PortalShell
      portalBadge="وحدة المنافذ والإفراج الجمركي — استلام المستندات اليدوي"
      titleAr="استلام وتسجيل مستندات إذن الاستيراد الورقية"
      subtitleAr="تسجيل المستندات المستلمة ورقياً من إدارة الاستيراد (مع جاهزية الربط الإلكتروني المستقبلي دون اعتماد تلقائي للشحنة)"
    >
      <form
        onSubmit={handleSubmit}
        style={{ maxWidth: 680, background: '#ffffff', color: '#0f172a', padding: 24, borderRadius: 10, border: '1px solid #e2e8f0' }}
      >
        <h2 style={{ marginTop: 0, fontSize: 17 }}>نموذج استلام ملف ورقي جديد (POST /api/v1/ports-clearance/receipts)</h2>
        <div style={{ display: 'grid', gap: 12 }}>
          <input
            type="text"
            required
            placeholder="رقم إذن الاستيراد (مثال: IMP-2026-045)"
            value={importPermitNumber}
            onChange={(e) => setImportPermitNumber(e.target.value)}
            style={{ padding: 10, borderRadius: 6, border: '1px solid #cbd5e1' }}
          />
          <input
            type="text"
            required
            placeholder="الرقم المرجعي للملف الورقي (مثال: PHY-ADEN-2026-101)"
            value={physicalRefNumber}
            onChange={(e) => setPhysicalRefNumber(e.target.value)}
            style={{ padding: 10, borderRadius: 6, border: '1px solid #cbd5e1' }}
          />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
            <input
              type="number"
              required
              min={1}
              placeholder="معرف الشركة"
              value={companyId}
              onChange={(e) => setCompanyId(e.target.value)}
              style={{ padding: 10, borderRadius: 6, border: '1px solid #cbd5e1' }}
            />
            <input
              type="number"
              required
              min={1}
              placeholder="عدد المستندات"
              value={documentCount}
              onChange={(e) => setDocumentCount(e.target.value)}
              style={{ padding: 10, borderRadius: 6, border: '1px solid #cbd5e1' }}
            />
            <select
              value={receivingStatus}
              onChange={(e) => setReceivingStatus(e.target.value)}
              style={{ padding: 10, borderRadius: 6, border: '1px solid #cbd5e1' }}
            >
              <option value="RECEIVED">مستلم (RECEIVED)</option>
              <option value="PARTIALLY_RECEIVED">مستلم جزئياً</option>
              <option value="UNDER_REVIEW">قيد المراجعة</option>
              <option value="COMPLETE">مكتمل</option>
              <option value="MISSING_DOCUMENTS">مستندات ناقصة</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={submitting}
            style={{
              padding: 12,
              background: submitting ? '#94a3b8' : ENTERPRISE_PALETTE.primaryNavy,
              color: '#ffffff',
              border: 'none',
              borderRadius: 8,
              fontWeight: 700,
              cursor: submitting ? 'not-allowed' : 'pointer',
            }}
          >
            {submitting ? 'جاري التسجيل...' : 'تسجيل استلام المستندات الورقية'}
          </button>
        </div>

        {error && <div role="alert" style={{ marginTop: 14, padding: 10, background: '#fef2f2', color: '#991b1b', borderRadius: 6 }}>{error}</div>}
        {data?.data && (
          <div role="status" style={{ marginTop: 14, padding: 10, background: '#f0fdf4', color: '#166534', borderRadius: 6, fontWeight: 600 }}>
            تم تسجيل الاستلام بنجاح (#{data.data.id} — إذن {data.data.importPermitNumber}). ملاحظة رقابية: استلام الإذن لا يعني اعتماد الشحنة تلقائياً.
          </div>
        )}
      </form>
    </PortalShell>
  );
}
