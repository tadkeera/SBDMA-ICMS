import React from 'react';
import { EnterpriseDashboard } from '@/ui/components/EnterpriseDashboard';
import { PortalShell } from '@/ui/components/PortalShell';

export default function EmployeesPortalPage(): React.ReactElement {
  return (
    <PortalShell
      portalBadge="بوابة الموظفين والرقابة — /employees"
      titleAr="منظومة الرقابة والتفتيش والمختبر والمنافذ"
      subtitleAr="لوحة معلومات التفتيش والرقابة المباشرة من قاعدة البيانات — الشحنات، التحريز، المختبر، وCAPA"
    >
      <EnterpriseDashboard />
    </PortalShell>
  );
}
