'use client';

import React, { useEffect, useState } from 'react';
import { PortalShell } from '@/ui/components/PortalShell';
import { EmptyState, ErrorStateWithRetry, LoadingSkeleton } from '@/ui/components/StateViews';
import { ENTERPRISE_PALETTE } from '@/ui/theme/theme-tokens';

interface ShipmentRow {
  id: string;
  shipmentNumber: string;
  importPermitNumber: string;
  status: string;
  arrivalDate: string;
}

export default function CompanyPortalPage(): React.ReactElement {
  const [rows, setRows] = useState<ShipmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadShipments = async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/v1/shipments?page=1&pageSize=20');
      const json = (await res.json()) as { data?: ShipmentRow[]; message_ar?: string };
      if (!res.ok) {
        setError(json.message_ar ?? 'يرجى تسجيل الدخول بحساب الشركة لعرض الشحنات');
      } else {
        setRows(json.data ?? []);
      }
    } catch {
      setError('تعذر الاتصال بالخادم لجلب شحنات الشركة');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadShipments();
  }, []);

  return (
    <PortalShell
      portalBadge="بوابة الشركات المستوردة — /company"
      titleAr="بوابة الشركات المستوردة والمستودعات"
      subtitleAr="معزولة بالكامل بنطاق الشركة (company_id) — الشحنات، المستندات، طلبات النقل، ومتابعة CAPA"
    >
      <div style={{ background: '#ffffff', color: '#0f172a', borderRadius: 10, padding: 20, border: '1px solid #e2e8f0' }}>
        <h2 style={{ marginTop: 0, fontSize: 17 }}>شحنات الشركة المسجلة (GET /api/v1/shipments)</h2>
        {loading ? (
          <LoadingSkeleton label="جاري تحميل شحنات الشركة..." />
        ) : error ? (
          <ErrorStateWithRetry message={error} onRetry={() => void loadShipments()} />
        ) : rows.length === 0 ? (
          <EmptyState message="لا توجد شحنات مسجلة لهذه الشركة حالياً" />
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: ENTERPRISE_PALETTE.primaryNavy, color: '#ffffff' }}>
                <th style={{ padding: 10, textAlign: 'right' }}>رقم الشحنة</th>
                <th style={{ padding: 10, textAlign: 'right' }}>إذن الاستيراد</th>
                <th style={{ padding: 10, textAlign: 'right' }}>تاريخ الوصول</th>
                <th style={{ padding: 10, textAlign: 'right' }}>الحالة</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                  <td style={{ padding: 10, fontWeight: 700 }}>{r.shipmentNumber}</td>
                  <td style={{ padding: 10 }}>{r.importPermitNumber}</td>
                  <td style={{ padding: 10 }}>{r.arrivalDate.slice(0, 10)}</td>
                  <td style={{ padding: 10 }}>{r.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </PortalShell>
  );
}
