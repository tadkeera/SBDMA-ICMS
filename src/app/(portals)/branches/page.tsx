'use client';

import React, { useState } from 'react';
import { PortalShell } from '@/ui/components/PortalShell';
import { useIdempotentSubmit } from '@/ui/hooks/useIdempotentMutation';

interface QrVerifyApiResponse {
  data: {
    valid: boolean;
    status: string;
    permitNumber: string;
    messageAr: string;
    messageEn: string;
  };
}

export default function BranchesPortalPage(): React.ReactElement {
  const [permitNumber, setPermitNumber] = useState('');
  const [signature, setSignature] = useState('');
  const [keyVersion, setKeyVersion] = useState('v1');
  const [checkpointId, setCheckpointId] = useState('1');
  const { submitting, error, data, submit } = useIdempotentSubmit<QrVerifyApiResponse>();

  const handleVerify = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    await submit('/api/v1/transit/verify-qr', {
      permitNumber,
      signature,
      keyVersion,
      checkpointId: Number(checkpointId),
    });
  };

  return (
    <PortalShell
      portalBadge="بوابة الفروع ونقاط التفتيش — /branches"
      titleAr="بوابة فروع الهيئة ونقاط التفتيش الميدانية"
      subtitleAr="التحقق الفوري من تصاريح النقل الإلكترونية (QR HMAC-SHA256) وتأكيد المرور والوصول"
    >
      <form
        onSubmit={handleVerify}
        style={{
          maxWidth: 640,
          padding: 24,
          border: '1px solid #cbd5e1',
          borderRadius: 10,
          background: '#ffffff',
          color: '#0f172a',
        }}
      >
        <h2 style={{ marginTop: 0 }}>التحقق من تصريح نقل (QR Verification)</h2>
        <div style={{ display: 'grid', gap: 12 }}>
          <input
            type="text"
            required
            placeholder="رقم التصريح (مثال: TP-2026-001)"
            value={permitNumber}
            onChange={(e) => setPermitNumber(e.target.value)}
            style={{ padding: 10, borderRadius: 6, border: '1px solid #94a3b8' }}
          />
          <input
            type="text"
            required
            placeholder="توقيع QR (HMAC-SHA256 Hex)"
            value={signature}
            onChange={(e) => setSignature(e.target.value)}
            style={{ padding: 10, borderRadius: 6, border: '1px solid #94a3b8' }}
          />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <input
              type="text"
              required
              placeholder="إصدار المفتاح (v1)"
              value={keyVersion}
              onChange={(e) => setKeyVersion(e.target.value)}
              style={{ padding: 10, borderRadius: 6, border: '1px solid #94a3b8' }}
            />
            <input
              type="number"
              required
              min={1}
              placeholder="معرف نقطة التفتيش"
              value={checkpointId}
              onChange={(e) => setCheckpointId(e.target.value)}
              style={{ padding: 10, borderRadius: 6, border: '1px solid #94a3b8' }}
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            style={{
              padding: 12,
              background: submitting ? '#94a3b8' : '#0f766e',
              color: '#ffffff',
              border: 'none',
              borderRadius: 8,
              fontWeight: 700,
              cursor: submitting ? 'not-allowed' : 'pointer',
            }}
          >
            {submitting ? 'جاري التحقق من الخادم...' : 'تحقق من التصريح الآن'}
          </button>
        </div>

        {error && (
          <div role="alert" style={{ marginTop: 16, padding: 12, background: '#fef2f2', color: '#991b1b', borderRadius: 6 }}>
            {error}
          </div>
        )}

        {data?.data && (
          <div
            role="status"
            style={{
              marginTop: 16,
              padding: 12,
              borderRadius: 6,
              background: data.data.valid ? '#f0fdf4' : '#fef2f2',
              color: data.data.valid ? '#166534' : '#991b1b',
              fontWeight: 600,
            }}
          >
            الحالة: {data.data.status} — {data.data.messageAr}
          </div>
        )}
      </form>
    </PortalShell>
  );
}
