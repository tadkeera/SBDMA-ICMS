'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as echarts from 'echarts';
import { ENTERPRISE_PALETTE } from '@/ui/theme/theme-tokens';
import { EmptyState, ErrorStateWithRetry, LoadingSkeleton } from '@/ui/components/StateViews';

export interface DashboardSummaryData {
  kpis: {
    totalInspections: number;
    completedInspections: number;
    pendingInspections: number;
    passedInspections: number;
    failedInspections: number;
    totalShipments: number;
    activeQuarantine: number;
    activeTransitPermits: number;
    openViolations: number;
    passRatePct: number;
  };
  recentInspections: Array<{
    id: string;
    warehouseId: string;
    inspectorId: string;
    status: string;
    totalScore: number | null;
    hasCritical: boolean;
    inspectedAt: string;
  }>;
  recentActivity: Array<{
    id: string;
    action: string;
    entityType: string;
    entityId: string;
    createdAt: string;
  }>;
}

function KpiCardsStrip({ kpis }: { kpis: DashboardSummaryData['kpis'] }): React.ReactElement {
  const cards = [
    { label: 'إجمالي عمليات التفتيش', value: kpis.totalInspections, color: ENTERPRISE_PALETTE.primaryNavy },
    { label: 'التفتيش المكتمل', value: kpis.completedInspections, color: ENTERPRISE_PALETTE.warningOrange },
    { label: 'قيد الانتظار', value: kpis.pendingInspections, color: ENTERPRISE_PALETTE.secondaryBlue },
    { label: 'مطابق / ناجح', value: kpis.passedInspections, color: ENTERPRISE_PALETTE.successGreen },
    { label: 'مخالف / حرج', value: kpis.failedInspections, color: ENTERPRISE_PALETTE.dangerRed },
  ];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
      {cards.map((card) => (
        <div
          key={card.label}
          style={{
            background: '#ffffff',
            color: '#0f172a',
            borderRadius: 10,
            padding: '14px 16px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 1px 3px rgba(15,23,42,0.06)',
          }}
        >
          <div style={{ fontSize: 13, color: '#64748b', fontWeight: 600 }}>{card.label}</div>
          <div style={{ fontSize: 30, fontWeight: 800, margin: '6px 0' }}>{card.value}</div>
          <div style={{ height: 5, borderRadius: 99, background: card.color, width: '75%' }} />
        </div>
      ))}
    </div>
  );
}

function PassRateDonutCard({ kpis }: { kpis: DashboardSummaryData['kpis'] }): React.ReactElement {
  const donutRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!donutRef.current) return;
    const chart = echarts.init(donutRef.current);
    chart.setOption({
      tooltip: { trigger: 'item' },
      series: [
        {
          name: 'نسبة المطابقة',
          type: 'pie',
          radius: ['62%', '84%'],
          label: { show: false },
          data: [
            { value: kpis.passedInspections, name: 'مطابق', itemStyle: { color: ENTERPRISE_PALETTE.successGreen } },
            { value: kpis.pendingInspections, name: 'قيد الانتظار', itemStyle: { color: ENTERPRISE_PALETTE.warningOrange } },
            { value: kpis.failedInspections, name: 'مخالف', itemStyle: { color: ENTERPRISE_PALETTE.dangerRed } },
          ],
        },
      ],
    });
    return () => chart.dispose();
  }, [kpis]);

  return (
    <div style={{ background: '#ffffff', color: '#0f172a', borderRadius: 10, padding: 16, border: '1px solid #e2e8f0', textAlign: 'center' }}>
      <h3 style={{ margin: '0 0 8px', fontSize: 15 }}>نسبة المطابقة (Pass Rate)</h3>
      <div style={{ position: 'relative', height: 180 }}>
        <div ref={donutRef} style={{ width: '100%', height: 180 }} />
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none', fontSize: 24, fontWeight: 800, color: ENTERPRISE_PALETTE.primaryNavy }}>
          {kpis.passRatePct}%
        </div>
      </div>
    </div>
  );
}

function OperationsBarChart({ kpis }: { kpis: DashboardSummaryData['kpis'] }): React.ReactElement {
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!barRef.current) return;
    const chart = echarts.init(barRef.current);
    chart.setOption({
      tooltip: { trigger: 'axis' },
      grid: { left: 40, right: 20, top: 20, bottom: 30 },
      xAxis: { type: 'category', data: ['الشحنات', 'التحريز النشط', 'تصاريح النقل', 'المخالفات المفتوحة'] },
      yAxis: { type: 'value' },
      series: [
        {
          type: 'bar',
          barWidth: '42%',
          data: [
            { value: kpis.totalShipments, itemStyle: { color: ENTERPRISE_PALETTE.primaryNavy } },
            { value: kpis.activeQuarantine, itemStyle: { color: ENTERPRISE_PALETTE.warningOrange } },
            { value: kpis.activeTransitPermits, itemStyle: { color: ENTERPRISE_PALETTE.secondaryBlue } },
            { value: kpis.openViolations, itemStyle: { color: ENTERPRISE_PALETTE.dangerRed } },
          ],
        },
      ],
    });
    return () => chart.dispose();
  }, [kpis]);

  return (
    <div style={{ background: '#ffffff', color: '#0f172a', borderRadius: 10, padding: 16, border: '1px solid #e2e8f0' }}>
      <h3 style={{ margin: '0 0 8px', fontSize: 15 }}>توزيع العمليات الرقابية المباشرة</h3>
      <div ref={barRef} style={{ width: '100%', height: 220 }} />
    </div>
  );
}

export function EnterpriseDashboard(): React.ReactElement {
  const [data, setData] = useState<DashboardSummaryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  const loadSummary = async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/v1/dashboard/summary');
      const json = (await res.json()) as { data?: DashboardSummaryData; message_ar?: string };
      if (!res.ok) {
        setError(json.message_ar ?? 'يرجى تسجيل الدخول لعرض مؤشرات لوحة المعلومات الحقيقية');
        setData(null);
      } else if (json.data) {
        setData(json.data);
      }
    } catch {
      setError('تعذر الاتصال بالخادم لجلب مؤشرات لوحة المعلومات');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSummary();
  }, []);

  if (loading) return <LoadingSkeleton label="جاري تحميل مؤشرات الرقابة والتفتيش من قاعدة البيانات..." />;
  if (error) return <ErrorStateWithRetry message={error} onRetry={() => void loadSummary()} />;
  if (!data) return <EmptyState message="لا توجد بيانات متاحة حالياً" />;

  const filteredRows = data.recentInspections.filter((row) => {
    const matchesStatus = statusFilter === 'ALL' || row.status === statusFilter;
    const matchesSearch = !search.trim() || row.id.includes(search) || row.warehouseId.includes(search);
    return matchesStatus && matchesSearch;
  });

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <KpiCardsStrip kpis={data.kpis} />

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2.2fr) minmax(260px, 1fr)', gap: 16 }}>
        <div style={{ display: 'grid', gap: 16 }}>
          <div style={{ background: '#ffffff', color: '#0f172a', borderRadius: 10, padding: 16, border: '1px solid #e2e8f0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {['ALL', 'SCHEDULED', 'IN_PROGRESS', 'COMPLETED'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    style={{
                      padding: '5px 12px',
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                      background: statusFilter === st ? ENTERPRISE_PALETTE.primaryNavy : '#f8fafc',
                      color: statusFilter === st ? '#ffffff' : '#0f172a',
                      cursor: 'pointer',
                      fontSize: 12,
                      fontWeight: 600,
                    }}
                  >
                    {st}
                  </button>
                ))}
              </div>
              <input
                type="search"
                placeholder="بحث برقم المحضر أو المستودع..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid #cbd5e1', minWidth: 200 }}
              />
            </div>

            {filteredRows.length === 0 ? (
              <EmptyState message="لا توجد عمليات تفتيش مطابقة لمعايير البحث" />
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: ENTERPRISE_PALETTE.primaryNavy, color: '#ffffff' }}>
                    <th style={{ padding: 10, textAlign: 'right' }}>رقم التفتيش</th>
                    <th style={{ padding: 10, textAlign: 'right' }}>المستودع</th>
                    <th style={{ padding: 10, textAlign: 'right' }}>الدرجة</th>
                    <th style={{ padding: 10, textAlign: 'right' }}>الحالة</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.map((row) => (
                    <tr key={row.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                      <td style={{ padding: 10, fontWeight: 700 }}>INSP-{row.id}</td>
                      <td style={{ padding: 10 }}>WH-{row.warehouseId}</td>
                      <td style={{ padding: 10 }}>{row.totalScore !== null ? `${row.totalScore}%` : '—'}</td>
                      <td style={{ padding: 10 }}>
                        <span
                          style={{
                            padding: '3px 10px',
                            borderRadius: 99,
                            fontSize: 11,
                            fontWeight: 700,
                            color: '#ffffff',
                            background: row.hasCritical
                              ? ENTERPRISE_PALETTE.dangerRed
                              : row.status === 'COMPLETED'
                                ? ENTERPRISE_PALETTE.successGreen
                                : ENTERPRISE_PALETTE.warningOrange,
                          }}
                        >
                          {row.hasCritical ? 'مخالف حرج' : row.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <OperationsBarChart kpis={data.kpis} />
        </div>

        <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
          <PassRateDonutCard kpis={data.kpis} />
          <div style={{ background: '#ffffff', color: '#0f172a', borderRadius: 10, padding: 16, border: '1px solid #e2e8f0' }}>
            <h3 style={{ margin: '0 0 10px', fontSize: 15 }}>النشاطات الأخيرة</h3>
            {data.recentActivity.length === 0 ? (
              <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>لا توجد نشاطات مسجلة بعد.</p>
            ) : (
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 }}>
                {data.recentActivity.map((act) => (
                  <li key={act.id} style={{ fontSize: 12, paddingBottom: 6, borderBottom: '1px solid #f1f5f9' }}>
                    <strong>{act.action}</strong> — {act.entityType} #{act.entityId}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
