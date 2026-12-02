'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as echarts from 'echarts';
import { ENTERPRISE_PALETTE } from '../theme/theme-tokens';

interface DashboardSummaryData {
  totalShipments: number;
  quarantinedBatches: number;
  passedLabResults: number;
  failedLabResults: number;
  activeViolations: number;
  recentShipments: Array<{
    id: string;
    shipmentNumber: string;
    status: string;
    arrivalDate: string;
  }>;
}

function RoyalKpiCardsStrip({ data }: { data: DashboardSummaryData }): React.ReactElement {
  const royalCards = [
    { label: 'إجمالي الشحنات المسجلة', value: data.totalShipments, icon: '📦' },
    { label: 'تشغيلات قيد التحريز', value: data.quarantinedBatches, icon: '🔒' },
    { label: 'نتائج مخبرية مطابقة', value: data.passedLabResults, icon: '✅' },
    { label: 'مخالفات نشطة', value: data.activeViolations, icon: '⚠️' },
  ];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 16 }}>
      {royalCards.map((c) => (
        <div
          key={c.label}
          style={{
            background: ENTERPRISE_PALETTE.primaryNavyLight,
            color: '#ffffff',
            borderRadius: 16,
            padding: '20px 18px',
            textAlign: 'center',
            boxShadow: '0 6px 16px rgba(59, 82, 152, 0.22)',
          }}
        >
          <div style={{ fontSize: 22, marginBottom: 6 }}>{c.icon}</div>
          <div style={{ fontSize: 28, fontWeight: 900 }}>{c.value}</div>
          <div style={{ fontSize: 13, color: '#e0e7ff', marginTop: 4 }}>{c.label}</div>
        </div>
      ))}
    </div>
  );
}

function EChartBox({ option }: { option: echarts.EChartsOption }): React.ReactElement {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!ref.current) return;
    const chart = echarts.init(ref.current);
    chart.setOption(option);
    return () => {
      chart.dispose();
    };
  }, [option]);
  return <div ref={ref} style={{ width: '100%', height: 220 }} />;
}

function OperationsChartsRow({ data }: { data: DashboardSummaryData }): React.ReactElement {
  const areaOption: echarts.EChartsOption = {
    tooltip: { trigger: 'axis' },
    grid: { top: 20, right: 20, bottom: 28, left: 45 },
    xAxis: { type: 'category', data: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو'] },
    yAxis: { type: 'value' },
    series: [
      {
        name: 'الشحنات',
        type: 'line',
        smooth: true,
        areaStyle: { color: 'rgba(59, 82, 152, 0.35)' },
        lineStyle: { color: ENTERPRISE_PALETTE.primaryNavy, width: 3 },
        itemStyle: { color: ENTERPRISE_PALETTE.accentOrange },
        data: [
          Math.max(1, data.totalShipments),
          Math.max(1, data.passedLabResults + data.quarantinedBatches),
          Math.max(1, data.passedLabResults),
          Math.max(1, data.quarantinedBatches),
          Math.max(1, data.totalShipments),
          Math.max(1, data.totalShipments + data.passedLabResults),
        ],
      },
    ],
  };

  const barOption: echarts.EChartsOption = {
    tooltip: { trigger: 'axis' },
    grid: { top: 20, right: 20, bottom: 28, left: 45 },
    xAxis: { type: 'category', data: ['شحنات', 'تحريز', 'مطابق', 'مخالفات'] },
    yAxis: { type: 'value' },
    series: [
      {
        type: 'bar',
        barWidth: 28,
        data: [
          { value: data.totalShipments, itemStyle: { color: ENTERPRISE_PALETTE.primaryNavy, borderRadius: [6, 6, 0, 0] } },
          { value: data.quarantinedBatches, itemStyle: { color: ENTERPRISE_PALETTE.accentOrange, borderRadius: [6, 6, 0, 0] } },
          { value: data.passedLabResults, itemStyle: { color: ENTERPRISE_PALETTE.primaryNavyLight, borderRadius: [6, 6, 0, 0] } },
          { value: data.activeViolations, itemStyle: { color: ENTERPRISE_PALETTE.accentOrange, borderRadius: [6, 6, 0, 0] } },
        ],
      },
    ],
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 18 }}>
      <div style={{ background: '#ffffff', borderRadius: 16, padding: 18, boxShadow: '0 2px 10px rgba(15, 23, 42, 0.05)' }}>
        <h3 style={{ margin: '0 0 10px', fontSize: 15, color: ENTERPRISE_PALETTE.textDark }}>تطور العمليات الرقابية</h3>
        <EChartBox option={areaOption} />
      </div>
      <div style={{ background: '#ffffff', borderRadius: 16, padding: 18, boxShadow: '0 2px 10px rgba(15, 23, 42, 0.05)' }}>
        <h3 style={{ margin: '0 0 10px', fontSize: 15, color: ENTERPRISE_PALETTE.textDark }}>توزيع مؤشرات الرقابة</h3>
        <EChartBox option={barOption} />
      </div>
    </div>
  );
}

export function EnterpriseDashboard(): React.ReactElement {
  const [data, setData] = useState<DashboardSummaryData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/v1/dashboard/summary', { credentials: 'include' })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json?.error?.message_ar ?? 'يرجى تسجيل الدخول لعرض مؤشرات لوحة التحكم');
        if (active) setData(json.data);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : 'تعذر تحميل البيانات');
      });
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <div role="alert" style={{ padding: 16, borderRadius: 12, background: '#fff7ed', border: '1px solid #fed7aa', color: '#9a3412' }}>
        {error}
      </div>
    );
  }

  if (!data) {
    return <div style={{ padding: 16, color: ENTERPRISE_PALETTE.textMuted }}>جاري تحميل المؤشرات الحية من قاعدة البيانات...</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <RoyalKpiCardsStrip data={data} />
      <OperationsChartsRow data={data} />

      <div style={{ background: '#ffffff', borderRadius: 16, padding: 20, boxShadow: '0 2px 10px rgba(15, 23, 42, 0.05)' }}>
        <h3 style={{ margin: '0 0 14px', fontSize: 16, color: ENTERPRISE_PALETTE.textDark }}>جدول أحدث الشحنات المسجلة</h3>
        <div style={{ overflowX: 'auto', borderRadius: 12, border: '1px solid #e2e8f0' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: ENTERPRISE_PALETTE.tableHeaderBg, textAlign: 'right', color: ENTERPRISE_PALETTE.textDark }}>
                <th style={{ padding: '12px 14px' }}>رقم الشحنة</th>
                <th style={{ padding: '12px 14px' }}>الحالة الرقابية</th>
                <th style={{ padding: '12px 14px' }}>تاريخ الوصول</th>
              </tr>
            </thead>
            <tbody>
              {data.recentShipments.length === 0 ? (
                <tr>
                  <td colSpan={3} style={{ padding: 16, textAlign: 'center', color: ENTERPRISE_PALETTE.textMuted }}>
                    لا توجد شحنات مسجلة بعد.
                  </td>
                </tr>
              ) : (
                data.recentShipments.map((s) => (
                  <tr key={s.id} style={{ borderTop: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 14px', fontWeight: 700 }}>{s.shipmentNumber}</td>
                    <td style={{ padding: '12px 14px' }}>{s.status}</td>
                    <td style={{ padding: '12px 14px' }}>{new Date(s.arrivalDate).toLocaleDateString('ar-YE')}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
