# مصفوفة الصلاحيات والأدوار — RBAC Matrix (6-Dimension Model)

**النظام:** SBDMA-ICMS  
**المرحلة:** Stage 0 — Preliminary Matrix for Verification  

## 1. الأبعاد الستة للصلاحيات (`6-Dimension Permission Model`)
| الرمز | البعد | الوصف |
| :---: | :--- | :--- |
| **E** | `Execute` | تنفيذ العملية (إنشاء شحنة، سحب عينة، إدخال نتيجة، تفتيش، إنشاء طلب نقل) |
| **V** | `View` | المشاهدة والاستعلام ضمن النطاق المصرح به |
| **U** | `Edit` | تعديل السجلات المسموح بتعديلها (لا يشمل الجداول Append-Only) |
| **A** | `Approve` | اعتماد القرارات الرقابية (إفراج، فك تحريز، تصريح نقل، إغلاق CAPA، رفع حظر) |
| **X** | `Export` | تصدير التقارير والبيانات (PDF / Excel / CSV) |
| **M** | `User Admin` | إدارة المستخدمين والأدوار والإعدادات |

---

## 2. البوابات الأربع وعزل النطاق (`Portal & Scope Isolation`)
| البوابة | المسار | نطاق العزل الإلزامي (Server-Side) |
| :--- | :--- | :--- |
| **الإدارة التقنية** | `/control` | نظامي تقني فقط — **محظور تماماً من القرارات الرقابية (`TC-16`)** |
| **الموظفون والرقابة** | `/employees` | `port_id` / `department` / `governorate_id` حسب الدور |
| **الشركات والمستودعات** | `/company` | `company_id` صارم (يستحيل الوصول لسجلات أي شركة أخرى — `TC-06`) |
| **الفروع ونقاط التفتيش** | `/branches` | `branch_id` / `governorate_id` / `checkpoint_id` |

---

## 3. مصفوفة الأدوار والصلاحيات التفصيلية

| الدور (`role_code`) | البوابة | النطاق | الشحنات والتخليص | التحريز والأختام | المختبر والعينات | النقل وQR | التفتيش وCAPA | المخالفات والإتلاف | التقارير | الإعدادات والمستخدمين |
| :--- | :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`sys_admin`** (مدير النظام التقني) | `/control` | تقني شامل | `—` (**محظور**) | `—` (**محظور**) | `—` (**محظور**) | `—` (**محظور**) | `—` (**محظور**) | `—` (**محظور**) | `V, X` (تقنية) | `E, V, U, M` |
| **`reg_director`** (مدير الإدارة الرقابية) | `/employees` | مركزي / إدارة | `V, A, X` | `V, A, X` | `V, X` | `V, A, X` | `V, A, X` | `V, A, X` | `V, X` | `—` |
| **`port_inspector`** (مفتش منفذ) | `/employees` | `port_id` | `E, V, U` | `E, V` | `E, V` | `V` | `—` | `E, V` | `V` | `—` |
| **`warehouse_inspector`** (مفتش مستودعات) | `/employees` | `governorate_id` | `V` | `E, V` (زيارات) | `E, V` | `V` | `E, V, U` | `E, V` | `V` | `—` |
| **`lab_analyst`** (محلل المختبر) | `/employees` | المختبر | `V` (العينات) | `V` (العينات) | `E, V` | `—` | `—` | `—` | `V` | `—` |
| **`lab_supervisor`** (مشرف المختبر) | `/employees` | المختبر | `V` (العينات) | `V` (العينات) | `V, A, X` | `—` | `—` | `—` | `V, X` | `—` |
| **`enforcement_officer`** (مسؤول الإنفاذ) | `/employees` | مركزي / فرع | `V` | `V` | `V` | `V` | `V` | `E, V, U` | `V, X` | `—` |
| **`branch_officer`** (موظف فرع/نقطة تفتيش) | `/branches` | `branch_id` | `—` | `V` (حالة) | `—` | `E, V` (مسح QR وتأكيد مرور/وصول) | `—` | `E, V` (ضبط) | `V` | `—` |
| **`company_admin`** (مدير الشركة المستوردة) | `/company` | `company_id` | `E, V, U` (مسودة/مستندات) | `V` | `V` (المتاحة) | `E, V` (طلب نقل) | `V, E` (رد CAPA) | `V` | `V, X` (شركته) | `M` (مستخدمي شركته فقط) |
| **`company_operator`** (موظف الشركة) | `/company` | `company_id` | `E, V` | `V` | `V` | `E, V` | `V, E` (رد CAPA) | `V` | `V` | `—` |

---

## 4. قواعد فصل المهام الإلزامية (`Segregation of Duties & Maker-Checker`)
1. **حظر المدير التقني (`TC-16`):** يُرفض برمجياً في `src/policies/regulatory.policy.ts` أي طلب من `sys_admin` لتنفيذ أو اعتماد أي قرار رقابي (HTTP `403 Forbidden` + تسجيل في `audit.security_logs`).
2. **ثنائية التحقق (`Maker-Checker`):** في جميع عمليات الاعتماد (`release_decisions`, `quarantine_release_requests`, `lab_results`, `transit_permits`, `capa_notices` closure, `administrative_holds` lift, `disposal_orders`): يجب أن يتحقق الشرط `approver_id !== created_by`.
3. **الحماية من IDOR (`TC-06`, `TC-07`):** كل استعلام في طبقة `repositories` يستقبل `ScopeContext` (`userId`, `companyId`, `portId`, `branchId`) ويفرضه في جملة `WHERE` إلزامياً.
