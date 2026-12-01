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

  const usersData = [
    { username: 'sysadmin', email: 'sysadmin@sbdma.gov.ye', fullNameAr: 'مدير النظام التقني', fullNameEn: 'Technical Admin', roleCode: 'sys_admin', portId: null, branchId: null, companyId: null },
    { username: 'director', email: 'director@sbdma.gov.ye', fullNameAr: 'مدير الإدارة الرقابية', fullNameEn: 'Regulatory Director', roleCode: 'reg_director', portId: null, branchId: null, companyId: null },
    { username: 'inspector_aden', email: 'inspector.aden@sbdma.gov.ye', fullNameAr: 'مفتش ميناء عدن', fullNameEn: 'Aden Port Inspector', roleCode: 'port_inspector', portId: adenPort.id, branchId: null, companyId: null },
    { username: 'branch_aden', email: 'branch.aden@sbdma.gov.ye', fullNameAr: 'موظف فرع عدن', fullNameEn: 'Aden Branch Officer', roleCode: 'branch_officer', portId: null, branchId: adenBranch.id, companyId: null },
    { username: 'company_aden', email: 'admin@adenpharma.ye', fullNameAr: 'مدير شركة عدن للأدوية', fullNameEn: 'Aden Pharma Admin', roleCode: 'company_admin', portId: null, branchId: null, companyId: demoCompany.id },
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
        passwordHash: defaultPasswordHash,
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
