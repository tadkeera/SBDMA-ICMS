# قائمة التحقق الأمنية — Security Checklist (Stage 1 Baseline)

| الضابط الأمني | الحالة في المرحلة 1 | الدليل / الملف |
| :--- | :---: | :--- |
| تشفير كلمات المرور بـ `Argon2id` | ✅ مطبق ومختبر | `src/helpers/crypto.ts`, `tests/stage1-security-and-policies.test.ts` |
| دعم `TOTP 2FA` وجلسات `HTTP-only Secure Cookies` | ✅ مطبق ومختبر | `src/services/auth.service.ts`, `src/app/api/v1/auth/login/route.ts` |
| قفل تدريجي للحساب بعد محاولات فاشلة متتالية | ✅ مطبق ومختبر | `src/services/auth.service.ts` |
| إلغاء فوري لجميع جلسات المستخدم عند الأحداث الأمنية | ✅ مطبق | `AuthService.revokeAllSessionsOnSecurityEvent` |
| فصل المدير التقني (`sys_admin`) عن القرارات الرقابية (`TC-16`) | ✅ مطبق ومختبر | `src/policies/regulatory.policy.ts` |
| عزل الشركات والمنافذ (`TC-06`, `TC-07`) و`Maker-Checker` | ✅ مطبق ومختبر | `src/policies/regulatory.policy.ts` |
| تدوير مفاتيح `QR HMAC-SHA256` (`Key Versioning: kid`) | ✅ مطبق ومختبر | `src/helpers/crypto.ts` |
| أدنى امتياز لقاعدة البيانات (`sbdma_app`) وحماية `Append-Only` | ✅ موثق كـ SQL | `prisma/sql/001_roles_and_append_only_guards.sql` |
| ترويسات الأمان (`CSP`, `HSTS`, `X-Frame-Options`, `X-Content-Type-Options`) | ✅ مطبق | `next.config.ts` |
| إخفاء الأسرار وPII في السجلات (`Pino Redaction`) ومنع تسريب Stack Traces | ✅ مطبق | `src/helpers/logger.ts`, `src/middleware/error-handler.ts` |
