import type { Role } from './AuthProvider';

export const roleLabel: Record<Role, string> = {
  super_admin: 'مدير التطبيق',
  stage_admin: 'أمين مرحلة',
  servant: 'خادم',
};
