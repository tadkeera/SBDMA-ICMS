# دليل التشغيل المحلي المستقل — Local Autonomous Deployment Guide

## 1. التشغيل عبر Docker Compose (دون إنترنت)
1. انسخ `.env.example` إلى `.env` وحدّث كلمات المرور والمفاتيح السرية.
2. نفّذ: `docker compose up -d --build`.
3. شغّل الترحيلات والبذر: `docker exec sbdma_icms_app npx prisma migrate deploy && docker exec sbdma_icms_app npm run prisma:seed`.
4. افتح النظام محلياً على `http://localhost:3000`.

## 2. التشغيل المباشر على Windows (PowerShell)
نفّذ السكربت التلقائي: `.\scripts\install-local.ps1` ثم `npm run start`.

## 3. قائمة اختبار التشغيل المستقل بالكامل (`TC-19` — 14 خطوة)
1. تثبيت النظام على جهاز نظيف.
2. تشغيل PostgreSQL 16 محلياً وتطبيق `prisma/sql/001_roles_and_append_only_guards.sql`.
3. تشغيل التطبيق على `0.0.0.0:3000`.
4. تسجيل الدخول عبر `/api/v1/auth/login`.
5. إنشاء شحنة جديدة.
6. رفع مستند والتحقق من `Magic Bytes` و`SHA-256`.
7. تنفيذ إجراءات التفتيش وتقييم المستودع.
8. تسجيل عينة مختبر.
9. إدخال واعتماد نتيجة المختبر (`PASS`).
10. إصدار تصريح نقل بين المحافظات.
11. توليد والتحقق من رمز `QR HMAC-SHA256`.
12. تصدير تقرير محلي.
13. **فصل الإنترنت فعلياً عن الجهاز.**
14. إعادة تنفيذ العمليات الأساسية والتأكد من صفر أخطاء شبكة وصفر اعتماديات CDN.
