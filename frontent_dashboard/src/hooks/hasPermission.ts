// hooks/usePermission.ts
// ─────────────────────────────────────────────────────────────
//  hook لصلاحية واحدة أو متعددة
//
//  الاستخدام:
//
//  // صلاحية واحدة
//  const canView = usePermission("view_pivot_table"); // true | false
//
//  // صلاحيات متعددة دفعة واحدة
//  const { canView, canEdit } = usePermissions({
//    canView: "view_pivot_table",
//    canEdit: "edit_users",
//  });
// ─────────────────────────────────────────────────────────────

import { useAuth } from "@/context/AuthContext";

// ① صلاحية واحدة
export function usePermission(permission: string): boolean {
  const { hasPermission } = useAuth();
  return hasPermission(permission);
}

// ② صلاحيات متعددة — يقبل object ويُرجع object بنفس المفاتيح
export function usePermissions<T extends Record<string, string>>(
  permissionsMap: T
): Record<keyof T, boolean> {
  const { hasPermission } = useAuth();
  return Object.fromEntries(
    Object.entries(permissionsMap).map(([key, perm]) => [
      key,
      hasPermission(perm),
    ])
  ) as Record<keyof T, boolean>;
}