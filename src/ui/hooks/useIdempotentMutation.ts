'use client';

import { useCallback, useState } from 'react';

export interface IdempotentSubmitState<TResponse> {
  submitting: boolean;
  error: string | null;
  data: TResponse | null;
  submit: (url: string, payload: unknown, method?: 'POST' | 'PUT' | 'PATCH') => Promise<TResponse | null>;
}

/**
 * Standard Section 9 Compliance:
 * - Generates a fresh Idempotency-Key per submission attempt.
 * - Locks submit button while in flight (Double-Submit Guard).
 * - Never displays optimistic regulatory success before HTTP 2xx confirmation.
 */
export function useIdempotentSubmit<TResponse>(): IdempotentSubmitState<TResponse> {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<TResponse | null>(null);

  const submit = useCallback(
    async (
      url: string,
      payload: unknown,
      method: 'POST' | 'PUT' | 'PATCH' = 'POST',
    ): Promise<TResponse | null> => {
      if (submitting) return null;
      setSubmitting(true);
      setError(null);

      const idempotencyKey =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

      try {
        const res = await fetch(url, {
          method,
          headers: {
            'Content-Type': 'application/json',
            'Idempotency-Key': idempotencyKey,
          },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const errJson = (await res.json().catch(() => null)) as { message_ar?: string } | null;
          setError(errJson?.message_ar ?? 'فشلت العملية — تم الاحتفاظ بمدخلاتك لإعادة المحاولة');
          return null;
        }

        const okJson = (await res.json()) as TResponse;
        setData(okJson);
        return okJson;
      } catch {
        setError('تعذر الاتصال بالخادم — تم الاحتفاظ بمسودة النموذج');
        return null;
      } finally {
        setSubmitting(false);
      }
    },
    [submitting],
  );

  return { submitting, error, data, submit };
}

export function saveFormDraft(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  window.sessionStorage.setItem(`sbdma_draft:${key}`, JSON.stringify(value));
}

export function loadFormDraft<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  const raw = window.sessionStorage.getItem(`sbdma_draft:${key}`);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}
