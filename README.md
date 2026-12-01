# نظام الرقابة والإدارة الدوائية (SBDMA-ICMS)

**الإصدار:** `1.0.0`  
**الجهة المالكة:** الهيئة العليا للأدوية والمستلزمات الطبية (SBDMA) — عدن، الجمهورية اليمنية  
**نموذج النشر:** سحابي للتطوير (`Vercel + Supabase PostgreSQL 16`) ← ثم تشغيل محلي مستقل بالكامل دون إنترنت (`On-Premise Autonomous Deployment`)

---

## التشغيل السريع (Development & Local On-Premise)
```bash
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed
npm run dev
```

## أوامر التحقق والجودة
* `npm run typecheck` — فحص TypeScript الصارم (`strict: true`, `noUncheckedIndexedAccess: true`).
* `npm run lint:arch` — فرض الحدود المعمارية ومنع الاعتماديات الدائرية.
* `npm test` — تشغيل اختبارات الوحدة والتكامل والأمن (`Vitest`).
* `npm run build` — بناء نسخة الإنتاج (`Next.js`).
* `npm run backup:create && npm run backup:test-restore` — إنشاء نسخة احتياطية مشفرة واختبار استعادتها (`TC-18`).
* `npm run audit:verify` — فحص سلامة سلسلة سجل التدقيق (`TC-17`).

## الوثائق المعتمدة
* `docs/EXECUTION_PLAN.md` — خطة التنفيذ المرحلية.
* `docs/RTM.md` — مصفوفة تتبع المتطلبات.
* `docs/RBAC_MATRIX.md` — مصفوفة الصلاحيات سداسية الأبعاد.
* `docs/ARCHITECTURE.md` & `docs/DB_SCHEMA.md` — المعمارية وقاعدة البيانات (8 مخططات).
* `docs/LOCAL_DEPLOYMENT_GUIDE.md` — دليل التشغيل المحلي المستقل واختبار الـ 14 خطوة (`TC-19`).
* `docs/ADMIN_RUNBOOK.md`, `docs/BACKUP_DR_PLAN.md`, `docs/RELEASE_RUNBOOK.md`, `docs/SECURITY_CHECKLIST.md`.

---
تطوير: [إبداع للاستضافة](https://ebda3-k.com)
