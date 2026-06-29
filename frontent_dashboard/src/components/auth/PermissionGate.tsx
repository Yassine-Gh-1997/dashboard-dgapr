"use client";

// ─────────────────────────────────────────────────────────────
//  components/auth/PermissionGate.tsx
//
//  مكوّن يعرض children فقط إذا كان المستخدم يملك الصلاحية
//
//  الاستخدام:
//
//  // إخفاء بدون بديل
//  <PermissionGate permission="edit_users">
//    <button>حذف</button>
//  </PermissionGate>
//
//  // مع رسالة بديلة
//  <PermissionGate permission="export_data" fallback={<p>لا صلاحية</p>}>
//    <ExportButton />
//  </PermissionGate>
// ─────────────────────────────────────────────────────────────

import React from "react";
import { useAuth } from "@/context/AuthContext";

interface Props {
  permission: string; // اسم الصلاحية المطلوبة
  fallback?: React.ReactNode; // يُعرض إذا لم تتوفر الصلاحية
  children: React.ReactNode;
}

export function PermissionGate({
  permission,
  fallback = null,
  children,
}: Props) {
  const { hasPermission } = useAuth();
  console.log("Checking:", permission);
  console.log("Result:", hasPermission(permission));
  if (!hasPermission(permission)) return <>{fallback}</>;
  return <>{children}</>;
}
