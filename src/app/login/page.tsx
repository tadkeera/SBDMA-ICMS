'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/ui/components/PortalShell';
import { useIdempotentSubmit } from '@/ui/hooks/useIdempotentMutation';

interface LoginApiResponse {
  data: {
    user: {
      portal: 'CONTROL' | 'EMPLOYEES' | 'COMPANY' | 'BRANCHES';
      fullNameAr: string;
    };
  };
}

export default function LoginPage(): React.ReactElement {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const { submitting, error, submit } = useIdempotentSubmit<LoginApiResponse>();

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    const res = await submit('/api/v1/auth/login', {
      username,
      password,
      ...(totpCode.trim() ? { totpCode: totpCode.trim() } : {}),
    });
    if (res?.data?.user?.portal) {
      const portalMap: Record<string, string> = {
        CONTROL: '/control',
        EMPLOYEES: '/employees',
        COMPANY: '/company',
        BRANCHES: '/branches',
      };
      router.push(portalMap[res.data.user.portal] ?? '/');
    }
  };

  return (
    <PortalShell
      portalBadge="تسجيل الدخول الآمن — Argon2id + 2FA"
      titleAr="الدخول إلى نظام الرقابة والإدارة الدوائية"
      subtitleAr="الهيئة العليا للأدوية والمستلزمات الطبية — عدن، الجمهورية اليمنية"
    >
      <form
        onSubmit={handleSubmit}
        style={{
          maxWidth: 440,
          margin: '24px auto',
          padding: 24,
          border: '1px solid #cbd5e1',
          borderRadius: 12,
          background: '#ffffff',
          color: '#0f172a',
        }}
      >
        <div style={{ marginBottom: 16 }}>
          <label htmlFor="username" style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>
            اسم المستخدم *
          </label>
          <input
            id="username"
            type="text"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            style={{ width: '100%', padding: 10, borderRadius: 6, border: '1px solid #94a3b8' }}
          />
        </div>

        <div style={{ marginBottom: 16 }}>
          <label htmlFor="password" style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>
            كلمة المرور *
          </label>
          <input
            id="password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{ width: '100%', padding: 10, borderRadius: 6, border: '1px solid #94a3b8' }}
          />
        </div>

        <div style={{ marginBottom: 16 }}>
          <label htmlFor="totpCode" style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>
            رمز التحقق الثنائي (2FA — عند التفعيل)
          </label>
          <input
            id="totpCode"
            type="text"
            inputMode="numeric"
            maxLength={6}
            placeholder="000000"
            value={totpCode}
            onChange={(e) => setTotpCode(e.target.value)}
            style={{ width: '100%', padding: 10, borderRadius: 6, border: '1px solid #94a3b8' }}
          />
        </div>

        {error && (
          <div role="alert" style={{ marginBottom: 16, padding: 10, background: '#fef2f2', color: '#991b1b', borderRadius: 6 }}>
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          style={{
            width: '100%',
            padding: 12,
            background: submitting ? '#94a3b8' : '#0f766e',
            color: '#ffffff',
            border: 'none',
            borderRadius: 8,
            fontWeight: 700,
            cursor: submitting ? 'not-allowed' : 'pointer',
          }}
        >
          {submitting ? 'جاري التحقق...' : 'تسجيل الدخول'}
        </button>
      </form>
    </PortalShell>
  );
}
