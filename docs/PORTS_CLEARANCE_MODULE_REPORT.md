# التقرير الفني والتسليم النهائي — وحدة رقابة المنافذ والإفراج الجمركي (`Ports & Clearance Module`)

**الإصدار:** `1.6.0`  
**التاريخ:** 2026-12-01  
**النظام الأساسي:** SBDMA-ICMS (Next.js 15 / TypeScript / PostgreSQL 16 / Prisma 6 / Vitest)

---

## 1. ملخص التكامل المعماري
تم تطوير **وحدة رقابة المنافذ والإفراج الجمركي** كوحدة متكاملة داخل البنية القائمة لنظام `SBDMA-ICMS` دون إعادة بناء النظام أو تكرار خدمات المصادقة أو التدقيق أو قاعدة البيانات:
* **إعادة الاستخدام الكامل:** المصادقة (`Argon2id` + `2FA` + `HttpOnly Cookies`)، مصفوفة الصلاحيات (`RBAC`)، عزل البيانات حسب المنفذ/الشركة، وسجل التدقيق المشفر (`AuditService`).
* **فصل الاستلام عن الاعتماد (القسم 5):** دعم استلام مستندات إذن الاستيراد الورقية يدوياً (`MANUAL_HARDCOPY`) بحالات استلام ثمانية مع جاهزية الربط الإلكتروني المستقبلي دون إنشاء APIs وهمية.

---

## 2. المكونات والخدمات المضافة
| الطبقة | الملف | الوظيفة |
|---|---|---|
| قاعدة البيانات | `prisma/schema.prisma` | جدول `regulatory.import_document_receipts` + ربطه بـ `Shipment -> Item -> Batch` |
| التحقق | `src/validators/ports-clearance.validator.ts` | مخططات Zod لاستلام المستندات الورقية وقرارات التشغيلات |
| منطق الأعمال | `src/services/ports-clearance.service.ts` | المطابقة اليدوية لإذن الاستيراد وكشف الأصناف غير المدرجة والكميات الزائدة (`autoApprovesShipment: false`) |
| محرك القرارات | `src/services/clearance-decision-engine.service.ts` | قرارات الإفراج على مستوى التشغيلة (`TEMPORARY_RELEASE`, `FINAL_RELEASE`, `REJECTED`) والقرارات المختلطة وسجل غير قابل للتعديل |
| سلسلة التبريد | `src/services/cold-chain-and-lab.service.ts` | التحقق من جهاز تتبع الحرارة (`2°C – 8°C`) وتوليد باركود العينات المحايد (`SBDMA-LAB-YYYY-XXXXXXXX`) |
| واجهات API | `/api/v1/ports-clearance/receipts`، `/decisions`، `/stats`، `/cold-chain` | نقاط API محمية بـ RBAC وموثقة في سجل التدقيق |
| الواجهة التفاعلية | `src/app/(portals)/employees/ports-clearance/page.tsx` | واجهة متكاملة بتصميم RTL الأزرق الملكي لاستلام المستندات وإصدار قرارات التشغيلات |

---

## 3. ملخص الأمان والتدقيق
* كل نقطة API محمية عبر `requireAuth` بصلاحيات دقيقة (`regulatory.shipment.view`, `regulatory.shipment.execute`, `regulatory.quarantine.approve`).
* سجل قرارات الإفراج غير قابل للتعديل (`Object.freeze`) ويُسجّل فوراً في `audit.audit_logs`.
* حساب `sys_admin` معزول تماماً عن الصلاحيات الرقابية وفق سياسة الفصل بين المهام.

---

## 4. نتائج الاختبارات الآلية والبناء
* **TypeScript (`npm run typecheck`):** 0 أخطاء.
* **فحص الحدود المعمارية (`npm run lint:arch`):** 0 انتهاكات اعتماد.
* **الاختبارات الآلية (`npm test`):** 38/38 اختبار ناجح عبر 10 ملفات اختبار.
* **بناء الإنتاج (`npm run build`):** نجاح بناء جميع المسارات (29 مساراً).
