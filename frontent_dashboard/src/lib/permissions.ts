// lib/permissions.ts

export const PERMISSIONS = {
  // ── لوحة التحكم ─────────────────────────────────────────
  VIEW_PIVOT_TABLE: "view_pivot_table",
  EDIT_PIVOT_TABLE: "edit_pivot_table",
  VIEW_RELEASED_TABLE: "view_released",
  VIEW_NEW_ENTRY_TABLE: "view_new_entry",

  // ── المستخدمون ───────────────────────────────────────────
  VIEW_USERS: "view_users",
  CREATE_USER: "create_user",
  EDIT_USER: "edit_user",
  DELETE_USER: "delete_user",
  LOOK_USER: "look_user",
  ASSIGN_GROUP: "assign_user",

  // ── المجموعات ────────────────────────────────────────────
  VIEW_GROUPS: "view_groups",
  MANAGE_GROUPS: "manage_groups",
  CREATE_GROUPS: "create_groups",
   // ── قواعد البيانات ───────────────────────────────────────
  VIEW_DATABASES:    "view_databases",
  CREATE_DATABASE:   "create_database",
  EDIT_DATABASE:     "edit_database",
  DELETE_DATABASE:   "delete_database",
  VIEW_DB_QUERIES:   "view_db_queries",

  // ── الصلاحيات ────────────────────────────────────────────
  VIEW_PERMISSIONS: "view_permissions",
  MANAGE_PERMISSIONS: "manage_permissions",

  // ── التقارير ─────────────────────────────────────────────
  VIEW_REPORTS: "view_reports",
  EXPORT_DATA: "export_data",

  // ── الموارد ──────────────────────────────────────────────
  VIEW_RESOURCES: "view_resources",
  MANAGE_RESOURCES: "manage_resources",
} as const;

// النوع المُشتق — مفيد للـ TypeScript
export type PermissionKey = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];
