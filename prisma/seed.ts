import { PrismaClient } from '@prisma/client';
import argon2 from 'argon2';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  // 1. Governorates
  const aden = await prisma.governorate.upsert({
    where: { code: 'YE-AD' },
    update: {},
    create: { code: 'YE-AD', nameAr: 'عدن', nameEn: 'Aden' },
  });

  const hadhramaut = await prisma.governorate.upsert({
    where: { code: 'YE-HD' },
    update: {},
    create: { code: 'YE-HD', nameAr: 'حضرموت', nameEn: 'Hadhramaut' },
  });

  await prisma.governorate.upsert({
    where: { code: 'YE-TA' },
    update: {},
    create: { code: 'YE-TA', nameAr: 'تعز', nameEn: 'Taiz' },
  });

  // 2. Branches & Ports
  const adenBranch = await prisma.branch.upsert({
    where: { code: 'BR-ADEN' },
    update: {},
    create: {
      governorateId: aden.id,
      code: 'BR-ADEN',
      nameAr: 'فرع عدن الرئيسي',
      nameEn: 'Aden Main Branch',
    },
  });

  const adenPort = await prisma.port.upsert({
    where: { code: 'PORT-ADEN-SEA' },
    update: {},
    create: {
      governorateId: aden.id,
      code: 'PORT-ADEN-SEA',
      nameAr: 'ميناء عدن البحري',
      nameEn: 'Aden Seaport',
      portType: 'SEA',
    },
  });

  await prisma.port.upsert({
    where: { code: 'PORT-WADIA-LAND' },
    update: {},
    create: {
      governorateId: hadhramaut.id,
      code: 'PORT-WADIA-LAND',
      nameAr: 'منفذ الوديعة البري',
      nameEn: 'Al-Wadia Land Port',
      portType: 'LAND',
    },
  });

  // 3. Roles (aligned with docs/RBAC_MATRIX.md)
  const rolesData = [
    { code: 'sys_admin', nameAr: 'مدير النظام التقني', nameEn: 'System Technical Admin', portal: 'CONTROL', isTechnical: true },
    { code: 'reg_director', nameAr: 'مدير الإدارة الرقابية', nameEn: 'Regulatory Director', portal: 'EMPLOYEES', isTechnical: false },
    { code: 'port_inspector', nameAr: 'مفتش منفذ', nameEn: 'Port Inspector', portal: 'EMPLOYEES', isTechnical: false },
    { code: 'warehouse_inspector', nameAr: 'مفتش مستودعات', nameEn: 'Warehouse Inspector', portal: 'EMPLOYEES', isTechnical: false },
    { code: 'lab_analyst', nameAr: 'محلل المختبر', nameEn: 'Lab Analyst', portal: 'EMPLOYEES', isTechnical: false },
    { code: 'lab_supervisor', nameAr: 'مشرف المختبر', nameEn: 'Lab Supervisor', portal: 'EMPLOYEES', isTechnical: false },
    { code: 'enforcement_officer', nameAr: 'مسؤول الإنفاذ', nameEn: 'Enforcement Officer', portal: 'EMPLOYEES', isTechnical: false },
    { code: 'branch_officer', nameAr: 'موظف فرع / نقطة تفتيش', nameEn: 'Branch / Checkpoint Officer', portal: 'BRANCHES', isTechnical: false },
    { code: 'company_admin', nameAr: 'مدير الشركة المستوردة', nameEn: 'Importing Company Admin', portal: 'COMPANY', isTechnical: false },
    { code: 'company_operator', nameAr: 'موظف الشركة المستوردة', nameEn: 'Importing Company Operator', portal: 'COMPANY', isTechnical: false },
  ];

  const roleMap = new Map<string, bigint>();
  for (const r of rolesData) {
    const role = await prisma.role.upsert({
      where: { code: r.code },
      update: {},
      create: r,
    });
    roleMap.set(r.code, role.id);
  }

  // 3b. 6-Dimension Permissions & Role-Permission Bindings (strictly zero regulatory perms for sys_admin)
  const permissionsData = [
    { code: 'system.settings.view', module: 'system', dimension: 'VIEW', nameAr: 'عرض إعدادات النظام', nameEn: 'View System Settings' },
    { code: 'system.settings.edit', module: 'system', dimension: 'EDIT', nameAr: 'تعديل إعدادات النظام', nameEn: 'Edit System Settings' },
    { code: 'users.admin', module: 'users', dimension: 'USER_ADMIN', nameAr: 'إدارة المستخدمين والأدوار', nameEn: 'Manage Users & Roles' },
    { code: 'audit.logs.view', module: 'audit', dimension: 'VIEW', nameAr: 'عرض والتحقق من سجل التدقيق', nameEn: 'View & Verify Audit Logs' },
    { code: 'regulatory.shipment.execute', module: 'regulatory', dimension: 'EXECUTE', nameAr: 'تسجيل وفحص الشحنات', nameEn: 'Register & Inspect Shipments' },
    { code: 'regulatory.shipment.view', module: 'regulatory', dimension: 'VIEW', nameAr: 'عرض الشحنات', nameEn: 'View Shipments' },
    { code: 'regulatory.quarantine.approve', module: 'regulatory', dimension: 'APPROVE', nameAr: 'اعتماد فك التحريز', nameEn: 'Approve Quarantine Release' },
    { code: 'regulatory.lab.execute', module: 'regulatory', dimension: 'EXECUTE', nameAr: 'إدخال نتائج المختبر', nameEn: 'Enter Lab Results' },
    { code: 'regulatory.lab.approve', module: 'regulatory', dimension: 'APPROVE', nameAr: 'اعتماد نتائج المختبر', nameEn: 'Approve Lab Results' },
    { code: 'inventory.transit.execute', module: 'inventory', dimension: 'EXECUTE', nameAr: 'طلب وتنفيذ النقل', nameEn: 'Request & Verify Transit' },
    { code: 'inventory.transit.approve', module: 'inventory', dimension: 'APPROVE', nameAr: 'اعتماد تصاريح النقل', nameEn: 'Approve Transit Permits' },
    { code: 'inspection.warehouse.execute', module: 'inspection', dimension: 'EXECUTE', nameAr: 'تنفيذ تفتيش المستودعات', nameEn: 'Execute Warehouse Inspection' },
    { code: 'enforcement.violation.approve', module: 'enforcement', dimension: 'APPROVE', nameAr: 'اعتماد قرارات الإنفاذ والحظر', nameEn: 'Approve Enforcement Decisions' },
    { code: 'reports.export', module: 'reporting', dimension: 'EXPORT', nameAr: 'تصدير التقارير', nameEn: 'Export Reports' },
  ];

  const permMap = new Map<string, bigint>();
  for (const p of permissionsData) {
    const perm = await prisma.permission.upsert({
      where: { code: p.code },
      update: {},
      create: p,
    });
    permMap.set(p.code, perm.id);
  }

  const roleBindings: Record<string, string[]> = {
    sys_admin: ['system.settings.view', 'system.settings.edit', 'users.admin', 'audit.logs.view', 'reports.export'],
    reg_director: [
      'regulatory.shipment.view',
      'regulatory.quarantine.approve',
      'inventory.transit.approve',
      'enforcement.violation.approve',
      'audit.logs.view',
      'reports.export',
    ],
    port_inspector: ['regulatory.shipment.execute', 'regulatory.shipment.view'],
    warehouse_inspector: ['regulatory.shipment.view', 'inspection.warehouse.execute'],
    lab_analyst: ['regulatory.lab.execute'],
    lab_supervisor: ['regulatory.lab.execute', 'regulatory.lab.approve', 'reports.export'],
    branch_officer: ['inventory.transit.execute'],
    company_admin: ['regulatory.shipment.execute', 'regulatory.shipment.view', 'inventory.transit.execute', 'reports.export'],
  };

  for (const [roleCode, perms] of Object.entries(roleBindings)) {
    const roleId = roleMap.get(roleCode);
    if (!roleId) continue;
    for (const permCode of perms) {
      const permissionId = permMap.get(permCode);
      if (!permissionId) continue;
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId, permissionId } },
        update: {},
        create: { roleId, permissionId },
      });
    }
  }

  // 4. Core System Settings (Centralized Settings)
  const settingsData = [
    { key: 'regulatory.min_shelf_life_pct', valueJson: 66.67, category: 'regulatory', description: 'الحد الأدنى لنسبة الصلاحية المتبقية للشحنة (%)' },
    { key: 'inspection.capa_critical_days', valueJson: 7, category: 'inspection', description: 'مهلة إغلاق CAPA حرجة بالأيام' },
    { key: 'security.session_idle_minutes', valueJson: 30, category: 'security', description: 'مدة انتهاء الجلسة عند الخمول (دقيقة)' },
    { key: 'security.session_absolute_hours', valueJson: 8, category: 'security', description: 'المدة القصوى للجلسة (ساعة)' },
    { key: 'feature.capa_auto_suspend', valueJson: false, category: 'features', description: 'Proposed PR-01: إيقاف تلقائي عند انتهاء CAPA حرجة (معطل افتراضياً)' },
    { key: 'feature.violation_appeals', valueJson: false, category: 'features', description: 'Proposed PR-02: مسار الاعتراضات الإلكتروني (معطل افتراضياً)' },
  ];

  for (const s of settingsData) {
    await prisma.systemSetting.upsert({
      where: { key: s.key },
      update: {},
      create: s,
    });
  }

  // 5. Initial Demo Company
  const demoCompany = await prisma.company.upsert({
    where: { licenseNumber: 'LIC-ADEN-2026-001' },
    update: {},
    create: {
      licenseNumber: 'LIC-ADEN-2026-001',
      nameAr: 'شركة عدن لاستيراد الأدوية',
      nameEn: 'Aden Pharma Import Co.',
      status: 'ACTIVE',
    },
  });

  // 6. Initial Users (Argon2id hashed)
  const defaultPasswordHash = await argon2.hash('Sbdma@2026!Secure', { type: argon2.argon2id });
  const adminPasswordHash = await argon2.hash('Admin@Sbdma2026!', { type: argon2.argon2id });

  const usersData = [
    { username: 'admin', email: 'admin@sbdma.gov.ye', fullNameAr: 'المسؤول العام للنظام', fullNameEn: 'System Administrator', roleCode: 'sys_admin', portId: null, branchId: null, companyId: null, passwordHash: adminPasswordHash },
    { username: 'sysadmin', email: 'sysadmin@sbdma.gov.ye', fullNameAr: 'مدير النظام التقني', fullNameEn: 'Technical Admin', roleCode: 'sys_admin', portId: null, branchId: null, companyId: null, passwordHash: defaultPasswordHash },
    { username: 'director', email: 'director@sbdma.gov.ye', fullNameAr: 'مدير الإدارة الرقابية', fullNameEn: 'Regulatory Director', roleCode: 'reg_director', portId: null, branchId: null, companyId: null, passwordHash: defaultPasswordHash },
    { username: 'inspector_aden', email: 'inspector.aden@sbdma.gov.ye', fullNameAr: 'مفتش ميناء عدن', fullNameEn: 'Aden Port Inspector', roleCode: 'port_inspector', portId: adenPort.id, branchId: null, companyId: null, passwordHash: defaultPasswordHash },
    { username: 'branch_aden', email: 'branch.aden@sbdma.gov.ye', fullNameAr: 'موظف فرع عدن', fullNameEn: 'Aden Branch Officer', roleCode: 'branch_officer', portId: null, branchId: adenBranch.id, companyId: null, passwordHash: defaultPasswordHash },
    { username: 'company_aden', email: 'admin@adenpharma.ye', fullNameAr: 'مدير شركة عدن للأدوية', fullNameEn: 'Aden Pharma Admin', roleCode: 'company_admin', portId: null, branchId: null, companyId: demoCompany.id, passwordHash: defaultPasswordHash },
  ];

  for (const u of usersData) {
    const roleId = roleMap.get(u.roleCode);
    if (!roleId) continue;
    await prisma.user.upsert({
      where: { username: u.username },
      update: {},
      create: {
        username: u.username,
        email: u.email,
        fullNameAr: u.fullNameAr,
        fullNameEn: u.fullNameEn,
        passwordHash: u.passwordHash,
        roleId,
        portId: u.portId,
        branchId: u.branchId,
        companyId: u.companyId,
      },
    });
  }

  console.log('SBDMA-ICMS seed completed successfully.');
}

main()
  .catch((err: unknown) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
