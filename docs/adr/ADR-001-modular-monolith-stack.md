# ADR-001: اعتماد معمارية Modular Monolith والحزمة التقنية الموحدة

* **الحالة:** معتمد (`Accepted`)
* **التاريخ:** 2026-12-01
* **المصدر:** Master Prompt V3.0 (§2، §3) وتقرير التحليل الفني

## السياق (Context)
تضمنت وثائق المشروع الأولية تعارضاً تقنياً بين عدة مقترحات (`PHP Native + MySQL/MariaDB` في SRS الأولي، و`Laravel 13 + PostgreSQL 18` في التقييم الفني، بينما يتطلب النشر المستهدف تشغيل تطويري سحابي عبر `Vercel + Supabase PostgreSQL 16` ثم نقل وتشغيل محلي مستقل بالكامل دون إنترنت `On-Premise`).

## القرار (Decision)
1. اعتماد معمارية **Modular Monolith** بهيكل طبقي صارم (`app`, `core`, `config`, `middleware`, `policies`, `validators`, `repositories`, `services`, `integrations`, `jobs`, `helpers`, `i18n`, `ui`) مع فرض الحدود آلياً عبر `eslint-plugin-boundaries` و`dependency-cruiser`.
2. تثبيت الحزمة التقنية التالية كمرجع وحيد ونهائي:
   * **Framework:** Next.js (App Router) + React 19 + TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`).
   * **UI & Charts:** Ant Design v5 (`ConfigProvider`) + Apache ECharts (خطوط وأيقونات وخرائط محلية بالكامل).
   * **Database & ORM:** PostgreSQL 16 LTS + Prisma (`multiSchema`).
   * **Auth:** Custom Auth (`Argon2id` + HTTP-only Secure Cookies + `TOTP 2FA`) مستقل تماماً عن Supabase Auth لضمان النقل المحلي دون أي تعديل.
   * **State & Validation:** TanStack Query v5 + Zod.

## التبعات (Consequences)
* توحيد قاعدة الشيفرة بلغة TypeScript بين الواجهة والخادم والسكربتات والاختبارات.
* إمكانية التشغيل السلس على `Vercel + Supabase` للتطوير والاختبار، وعلى `Node.js LTS + Docker + Windows PowerShell` محلياً دون إنترنت.
* منع تسرب الطبقات والاعتماديات الدائرية آلياً في كل عملية بناء.
