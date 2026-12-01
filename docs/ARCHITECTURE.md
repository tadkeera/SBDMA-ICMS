# المعمارية البرمجية — SBDMA-ICMS Architecture (Stage 1)

## 1. النمط المعماري: Modular Monolith
تم بناء النظام وفق معمارية **Modular Monolith** بفصل صارم للطبقات داخل `src/`:
* `src/app/`: مسارات Next.js App Router وواجهات REST API v1 (Thin Controllers فقط).
* `src/ui/`: مكونات الواجهة (خالية تماماً من منطق الأعمال أو استيراد الخدمات/المستودعات).
* `src/middleware/`: معالجة الأخطاء الموحدة، التتبع (`correlation_id`)، والمصادقة.
* `src/policies/`: حراس الصلاحيات (RBAC، عزل الشركات/المنافذ، `Maker-Checker`، وحظر `sys_admin` من القرارات الرقابية).
* `src/validators/`: مخططات `Zod` للتحقق من المدخلات.
* `src/services/`: منطق الأعمال وتنسيق المعاملات (`AuthService`, `SettingsService`, `CacheService`).
* `src/repositories/`: طبقة الوصول إلى البيانات (**الطبقة الوحيدة المصرح لها باستيراد `@prisma/client`**).
* `src/core/`: الكيانات، الأخطاء الموحدة (`AppError`)، وواجهات البنية التحتية (`IStorageProvider`, `ICacheProvider`, `IJobQueueProvider`, `INotificationProvider`, `IExternalAdapter`).
* `src/config/`, `src/helpers/`, `src/integrations/`, `src/jobs/`, `src/i18n/`.

## 2. فرض الحدود المعمارية آلياً (`npm run lint:arch`)
* `eslint-plugin-boundaries`: يمنع استيراد الطبقات غير المصرح بها ويفعل قواعد `no-explicit-any` و`complexity` و`no-empty`.
* `dependency-cruiser` (`.dependency-cruiser.cjs`): يمنع أي دورة اعتماد (`Zero Circular Dependencies`) ويحظر استيراد `@prisma/client` خارج `src/repositories/**`.
