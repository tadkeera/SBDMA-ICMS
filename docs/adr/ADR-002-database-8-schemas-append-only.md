# ADR-002: تصميم قاعدة البيانات بـ 8 مخططات منطقية وقواعد Append-Only

* **الحالة:** معتمد (`Accepted`)
* **التاريخ:** 2026-12-01
* **المصدر:** Master Prompt V3.0 (§4، §4.1)

## السياق (Context)
أشارت وثيقة التحليل الفني إلى عدم تطابق عدد الجداول المعلن (36 جدولاً مقابل 29 عنواناً) وغياب آليات صارمة لمنع تعديل سجل التشغيلات وسجل التدقيق ومنع الرصيد السالب تحت التزامن.

## القرار (Decision)
1. تقسيم قاعدة البيانات على **PostgreSQL 16 LTS** إلى **8 مخططات منطقية موحدة (`8 Logical Schemas`)**:
   `core`, `regulatory`, `inventory`, `inspection`, `enforcement`, `integration`, `audit`, `reporting`.
2. **الفصل الصارم بين `Soft Delete` و`Append-Only`:**
   * الجداول الإضافية فقط (`Strictly Append-Only`): `inventory.batch_ledger_transactions`, `audit.audit_logs`, `audit.status_histories`, `regulatory.release_decisions`, `regulatory.lab_results`, `regulatory.seal_movements`.
   * تُحمى بـ `REVOKE UPDATE, DELETE` عن حساب التطبيق `sbdma_app` + Triggers حامية؛ وأي تصحيح يتم عبر قيد عكسي (`reversal_of_id`).
3. **منع الرصيد السالب:** قفل الصفوف (`SELECT ... FOR UPDATE`) داخل معاملات محكمة + قيد `CHECK` يمنع الرصيد السالب.
4. **اللقطات التاريخية والتجزئة:** حفظ لقطات `JSONB` غير قابلة للتعديل للوثائق والتصاريح، وتطبيق Time-based Partitioning لجداول السجلات وحركات التشغيلات.

## التبعات (Consequences)
* سلامة محاسبية ورقابية كاملة لا يمكن تجاوزها من طبقة التطبيق.
* أداء مستقر طويل الأمد مع تراكم مئات الآلاف من السجلات.
