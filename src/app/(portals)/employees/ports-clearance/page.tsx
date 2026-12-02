'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { PortalShell } from '@/ui/components/PortalShell';
import { useIdempotentSubmit } from '@/ui/hooks/useIdempotentMutation';
import { ENTERPRISE_PALETTE } from '@/ui/theme/theme-tokens';

interface ReceiptItem {
  id: string;
  importPermitNumber: string;
  physicalRefNumber: string;
  deliveringDepartment: string;
  documentCount: number;
  receivingStatus: string;
  receivedDate: string;
}

function BatchDecisionPanel(): React.ReactElement {
  const [batchId, setBatchId] = useState('B-1001');
  const [currentStatus, setCurrentStatus] = useState('UNDER_INSPECTION');
  const [decision, setDecision] = useState('FINAL_RELEASE');
  const [reasonAr, setReasonAr] = useState('');
  const [coaVerified, setCoaVerified] = useState(true);
  const [coldChainCompliant, setColdChainCompliant] = useState(true);
  const [shelfLifeCompliant, setShelfLifeCompliant] = useState(true);
  const [labPassedOrExempt, setLabPassedOrExempt] = useState(true);
  const { submitting, error, data, submit } = useIdempotentSubmit<{ data: { batchId: string; newStatus: string; decidedAt: string } }>();

  const handleDecision = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    await submit('/api/v1/ports-clearance/decisions', {
      batchId,
      currentStatus,
      decision,
      reasonAr,
      coaVerified,
      coldChainCompliant,
      shelfLifeCompliant,
      labPassedOrExempt,
    });
  };

  return (
    <form
      onSubmit={handleDecision}
      style={{ background: '#ffffff', padding: 22, borderRadius: 16, border: '1px solid #e2e8f0', maxWidth: 720 }}
    >
      <h2 style={{ marginTop: 0, fontSize: 17 }}>إصدار قرار إفراج على مستوى التشغيلة (POST /api/v1/ports-clearance/decisions)</h2>
      <div style={{ display: 'grid', gap: 12 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
          <input value={batchId} onChange={(e) => setBatchId(e.target.value)} required placeholder="رقم التشغيلة" style={{ padding: 10, borderRadius: 8, border: '1px solid #cbd5e1' }} />
          <select value={currentStatus} onChange={(e) => setCurrentStatus(e.target.value)} style={{ padding: 10, borderRadius: 8, border: '1px solid #cbd5e1' }}>
            <option value="UNDER_INSPECTION">قيد الفحص (UNDER_INSPECTION)</option>
            <option value="TEMPORARY_RELEASE">إفراج مؤقت (TEMPORARY_RELEASE)</option>
          </select>
          <select value={decision} onChange={(e) => setDecision(e.target.value)} style={{ padding: 10, borderRadius: 8, border: '1px solid #cbd5e1' }}>
            <option value="TEMPORARY_RELEASE">إفراج مؤقت</option>
            <option value="FINAL_RELEASE">إفراج نهائي</option>
            <option value="REJECTED">رفض رقابي</option>
          </select>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, fontSize: 13 }}>
          <label><input type="checkbox" checked={coaVerified} onChange={(e) => setCoaVerified(e.target.checked)} /> شهادة التحليل (CoA) مطابقة</label>
          <label><input type="checkbox" checked={coldChainCompliant} onChange={(e) => setColdChainCompliant(e.target.checked)} /> سلسلة التبريد مطابقة</label>
          <label><input type="checkbox" checked={shelfLifeCompliant} onChange={(e) => setShelfLifeCompliant(e.target.checked)} /> الصلاحية المتبقية مطابقة</label>
          <label><input type="checkbox" checked={labPassedOrExempt} onChange={(e) => setLabPassedOrExempt(e.target.checked)} /> نتيجة المختبر ناجحة/معفاة</label>
        </div>

        <textarea
          required
          minLength={5}
          rows={2}
          placeholder="التسبيب الرقابي للقرار..."
          value={reasonAr}
          onChange={(e) => setReasonAr(e.target.value)}
          style={{ padding: 10, borderRadius: 8, border: '1px solid #cbd5e1' }}
        />

        <button
          type="submit"
          disabled={submitting}
          style={{ padding: 12, background: ENTERPRISE_PALETTE.primaryNavy, color: '#ffffff', border: 'none', borderRadius: 10, fontWeight: 700, cursor: 'pointer' }}
        >
          {submitting ? 'جاري اعتماد القرار...' : 'اعتماد قرار التشغيلة وحفظه في السجل'}
        </button>
      </div>

      {error && <div role="alert" style={{ marginTop: 12, padding: 10, background: '#fef2f2', color: '#991b1b', borderRadius: 8 }}>{error}</div>}
      {data?.data && (
        <div role="status" style={{ marginTop: 12, padding: 10, background: '#f0fdf4', color: '#166534', borderRadius: 8, fontWeight: 600 }}>
          تم تسجيل القرار غير القابل للتعديل للتشغيلة {data.data.batchId}: {data.data.newStatus}
        </div>
      )}
    </form>
  );
}

export default function PortsClearancePage(): React.ReactElement {
  const [activeTab, setActiveTab] = useState<'receipts' | 'decisions'>('receipts');
  const [importPermitNumber, setImportPermitNumber] = useState('');
  const [physicalRefNumber, setPhysicalRefNumber] = useState('');
  const [companyId, setCompanyId] = useState('1');
  const [documentCount, setDocumentCount] = useState('4');
  const [receivingStatus, setReceivingStatus] = useState('RECEIVED');
  const [receipts, setReceipts] = useState<ReceiptItem[]>([]);
  const { submitting, error, data, submit } = useIdempotentSubmit<{ data: { id: string; importPermitNumber: string } }>();

  const loadReceipts = useCallback(() => {
    fetch('/api/v1/ports-clearance/receipts?page=1&pageSize=20', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.data) setReceipts(json.data);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    loadReceipts();
  }, [loadReceipts]);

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
    loadReceipts();
  };

  return (
    <PortalShell
      portalBadge="وحدة المنافذ والإفراج الجمركي — الإصدار 1.5.0"
      titleAr="إدارة استلام المستندات الورقية وقرارات الإفراج الجمركي"
      subtitleAr="استلام أذونات الاستيراد الورقية وإصدار قرارات الإفراج على مستوى التشغيلة مع سجل تدقيق غير قابل للتعديل"
    >
      <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
        <button
          type="button"
          onClick={() => setActiveTab('receipts')}
          style={{
            padding: '10px 18px',
            borderRadius: 10,
            border: 'none',
            fontWeight: 700,
            cursor: 'pointer',
            background: activeTab === 'receipts' ? ENTERPRISE_PALETTE.primaryNavy : '#e2e8f0',
            color: activeTab === 'receipts' ? '#ffffff' : ENTERPRISE_PALETTE.textDark,
          }}
        >
          استلام المستندات الورقية ({receipts.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('decisions')}
          style={{
            padding: '10px 18px',
            borderRadius: 10,
            border: 'none',
            fontWeight: 700,
            cursor: 'pointer',
            background: activeTab === 'decisions' ? ENTERPRISE_PALETTE.primaryNavy : '#e2e8f0',
            color: activeTab === 'decisions' ? '#ffffff' : ENTERPRISE_PALETTE.textDark,
          }}
        >
          قرارات الإفراج على مستوى التشغيلة
        </button>
      </div>

      {activeTab === 'decisions' ? (
        <BatchDecisionPanel />
      ) : (
        <div style={{ display: 'grid', gap: 22 }}>
          <form
            onSubmit={handleSubmit}
            style={{ maxWidth: 720, background: '#ffffff', padding: 22, borderRadius: 16, border: '1px solid #e2e8f0' }}
          >
            <h2 style={{ marginTop: 0, fontSize: 17 }}>نموذج استلام ملف ورقي جديد (POST /api/v1/ports-clearance/receipts)</h2>
            <div style={{ display: 'grid', gap: 12 }}>
              <input type="text" required placeholder="رقم إذن الاستيراد (مثال: IMP-2026-045)" value={importPermitNumber} onChange={(e) => setImportPermitNumber(e.target.value)} style={{ padding: 10, borderRadius: 8, border: '1px solid #cbd5e1' }} />
              <input type="text" required placeholder="الرقم المرجعي للملف الورقي (مثال: PHY-ADEN-2026-101)" value={physicalRefNumber} onChange={(e) => setPhysicalRefNumber(e.target.value)} style={{ padding: 10, borderRadius: 8, border: '1px solid #cbd5e1' }} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <input type="number" required min={1} placeholder="معرف الشركة" value={companyId} onChange={(e) => setCompanyId(e.target.value)} style={{ padding: 10, borderRadius: 8, border: '1px solid #cbd5e1' }} />
                <input type="number" required min={1} placeholder="عدد المستندات" value={documentCount} onChange={(e) => setDocumentCount(e.target.value)} style={{ padding: 10, borderRadius: 8, border: '1px solid #cbd5e1' }} />
                <select value={receivingStatus} onChange={(e) => setReceivingStatus(e.target.value)} style={{ padding: 10, borderRadius: 8, border: '1px solid #cbd5e1' }}>
                  <option value="RECEIVED">مستلم (RECEIVED)</option>
                  <option value="PARTIALLY_RECEIVED">مستلم جزئياً</option>
                  <option value="UNDER_REVIEW">قيد المراجعة</option>
                  <option value="COMPLETE">مكتمل</option>
                  <option value="MISSING_DOCUMENTS">مستندات ناقصة</option>
                </select>
              </div>
              <button type="submit" disabled={submitting} style={{ padding: 12, background: ENTERPRISE_PALETTE.primaryNavy, color: '#ffffff', border: 'none', borderRadius: 10, fontWeight: 700, cursor: 'pointer' }}>
                {submitting ? 'جاري التسجيل...' : 'تسجيل استلام المستندات الورقية'}
              </button>
            </div>
            {error && <div role="alert" style={{ marginTop: 12, padding: 10, background: '#fef2f2', color: '#991b1b', borderRadius: 8 }}>{error}</div>}
            {data?.data && (
              <div role="status" style={{ marginTop: 12, padding: 10, background: '#f0fdf4', color: '#166534', borderRadius: 8, fontWeight: 600 }}>
                تم تسجيل الاستلام بنجاح (#{data.data.id} — إذن {data.data.importPermitNumber}).
              </div>
            )}
          </form>

          <div style={{ background: '#ffffff', borderRadius: 16, padding: 20, border: '1px solid #e2e8f0' }}>
            <h3 style={{ margin: '0 0 12px', fontSize: 16 }}>سجل الملفات الورقية المستلمة</h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: ENTERPRISE_PALETTE.tableHeaderBg, textAlign: 'right' }}>
                  <th style={{ padding: '10px 12px' }}>رقم إذن الاستيراد</th>
                  <th style={{ padding: '10px 12px' }}>المرجع الورقي</th>
                  <th style={{ padding: '10px 12px' }}>عدد المستندات</th>
                  <th style={{ padding: '10px 12px' }}>حالة الاستلام</th>
                </tr>
              </thead>
              <tbody>
                {receipts.length === 0 ? (
                  <tr><td colSpan={4} style={{ padding: 14, textAlign: 'center', color: ENTERPRISE_PALETTE.textMuted }}>لا توجد استلامات مسجلة بعد.</td></tr>
                ) : (
                  receipts.map((r) => (
                    <tr key={r.id} style={{ borderTop: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '10px 12px', fontWeight: 700 }}>{r.importPermitNumber}</td>
                      <td style={{ padding: '10px 12px' }}>{r.physicalRefNumber}</td>
                      <td style={{ padding: '10px 12px' }}>{r.documentCount}</td>
                      <td style={{ padding: '10px 12px' }}>{r.receivingStatus}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
