'use client';

import React from 'react';

export function LoadingSkeleton({ label = 'جاري تحميل البيانات...' }: { label?: string }): React.ReactElement {
  return (
    <div role="status" aria-live="polite" style={{ padding: 24, border: '1px solid #e2e8f0', borderRadius: 8, background: '#fff' }}>
      <p style={{ margin: 0, color: '#475569' }}>{label}</p>
    </div>
  );
}

export function EmptyState({ message = 'لا توجد سجلات مطابقة حالياً' }: { message?: string }): React.ReactElement {
  return (
    <div role="region" aria-label="Empty State" style={{ padding: 32, textAlign: 'center', border: '1px dashed #cbd5e1', borderRadius: 8 }}>
      <p style={{ margin: 0, color: '#64748b' }}>{message}</p>
    </div>
  );
}

export function ErrorStateWithRetry({
  message = 'تعذر تحميل البيانات من الخادم',
  onRetry,
}: {
  message?: string;
  onRetry: () => void;
}): React.ReactElement {
  return (
    <div role="alert" style={{ padding: 24, border: '1px solid #fecaca', background: '#fef2f2', borderRadius: 8 }}>
      <p style={{ margin: '0 0 12px', color: '#991b1b', fontWeight: 600 }}>{message}</p>
      <button
        type="button"
        onClick={onRetry}
        style={{ padding: '8px 16px', background: '#b91c1c', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }}
      >
        إعادة المحاولة
      </button>
    </div>
  );
}

export function OfflineStatusBanner({ isOffline }: { isOffline: boolean }): React.ReactElement | null {
  if (!isOffline) return null;
  return (
    <div
      role="status"
      aria-live="assertive"
      style={{ padding: '10px 16px', background: '#fef3c7', color: '#92400e', textAlign: 'center', fontWeight: 600 }}
    >
      وضع العمل دون اتصال نشط — يتم حفظ المسودات محلياً ولن تُفقد بياناتك.
    </div>
  );
}
