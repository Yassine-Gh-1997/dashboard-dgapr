//lib/api/types.ts
// ---------------- Common Types ----------------
export interface BaseEntity {
  id: number;
}
// ---------------- Enums ----------------
export type LanguageEnum = "ar" | "fr" | "en";
export type AccountTypeType = "central" | "etablisment";
// ---------------- User ----------------
export interface User extends BaseEntity {
  full_name: string;
  email: string;
  password?: string; // مطلوب عند الإنشاء، اختياري عند التعديل
  language: LanguageEnum;
  must_change_password: boolean;
  is_active: boolean;
  is_superuser: boolean;
  last_login?: string | null;
  last_password_change?: string | null;
  failed_login_attempts?: number;
  last_failed_login?: string | null;
  is_locked?: boolean;
  lock_expires_at?: string | null;
  // الأعمدة الجديدة المضافة في قاعدة البيانات
  dashboard_path?: string | null;
  account_type: AccountTypeType;
  etablisement_id?: number | null;
  // علاقات
  groups: Group[];
  //groups: Group[]
  allowed_resources: string[]; // قائمة UUIDs للموارد
  refresh_tokens?: RefreshToken[];
  permissions: string[];
}
export interface RefreshToken extends BaseEntity {
  user_id: number;
  token: string;
  user_agent?: string | null;
  ip?: string | null;
}
export interface LoginResponse extends User {
  access_token: string;
}

export interface ChangePasswordRequest {
  old_password: string;
  new_password: string;
}

export type ResourceType =
  | "page"
  | "component"
  | "sharedComponent"
  | "menu"
  | "navbar"
  | "sidebar";

// ---------------- Resource ----------------
export interface Resource extends BaseEntity {
  uuid: string;
  name: string;
  types: ResourceType;
  path?: string | null;
  is_public: boolean;
  resource_order: number;

  parent_id?: number | null;
  parent?: ResourceParent | null;
  children?: ResourceChild[];
  groups?: Group[];
  components?: ResourceChild[];

  // إضافة اختيارية للتداخل العميق
  nested_components?: Resource[];
}

// ---------------- Parent / Child ----------------
export interface ResourceParent {
  id: number;
  name: string;
  types: ResourceType;
}

export interface ResourceChild {
  id: number;
  name: string;
  types: ResourceType;

  // السماح بعمق إضافي
  children?: ResourceChild[];
  components?: ResourceChild[];
}

// ---------------- Group ----------------
export interface Group extends BaseEntity {
  name: string;
  description: string;

  // علاقات
  resources?: Resource[];
  users?: User[];
  permissions?: Permission[];
}
// ---------------- Pagination ----------------
export interface Pagination {
  skip: number;
  limit: number;
  total_count: number;
}

// ---------------- API Responses ----------------
export interface PaginatedResponse<T> {
  data: T[];
  pagination: Pagination;
}

export interface ApiError {
  detail: string;
}
// User Create
export interface UserCreate {
  full_name: string;
  email: string;
  password: string;
  language: LanguageEnum;
  is_active?: boolean;
  is_superuser?: boolean;
  groups?: number[]; // IDs للمجموعات
  dashboard_path?: string | null;
  account_type: AccountTypeType;
  etablisement_id?: number | null;
}

// User Update
export interface UserUpdate {
  full_name?: string;
  email?: string;
  password?: string;
  language?: LanguageEnum;
  is_active?: boolean;
  is_superuser?: boolean;
  groups?: number[]; // IDs للمجموعات
  dashboard_path?: string | null
  account_type?: AccountTypeType
  etablisement_id?: number | null
}
// -------------------- Params Types --------------------
export interface ListUsersParams {
  skip?: number;
  limit?: number;
  search?: string;
  sort_by?: "full_name" | "email" | "language" | "is_active" | "id";
  sort_order?: "asc" | "desc";
}

// -------------------- Create / Update --------------------
export interface GroupCreate {
  name: string;
  description?: string;
}

export interface GroupUpdate {
  name?: string;
  description?: string;
  resources?: number[];
  permissions?: number[];
}

// -------------------- Paginated Response --------------------

export interface GroupRead {
  id: number;
  name: string;
  description: string;
  resources?: Resource[];
  permissions?: Permission[];
}
export interface ListGroupsParams {
  skip?: number; // تخطي عدد معين من النتائج (pagination)
  limit?: number; // الحد الأقصى للنتائج
  search?: string; // البحث بالنص
  sort_by?: string; // العمود الذي يتم الترتيب حسبه
  sort_order?: "asc" | "desc"; // اتجاه الترتيب
}
// lib/api/types.ts

export interface ListResourcesParams {
  skip?: number;
  limit?: number;
  search?: string;
  types?: ResourceType; // نوع المورد
  is_public?: boolean; // فلتر الموارد العامة
  sort_by?: "name" | "types" | "id";
  sort_order?: "asc" | "desc";
}
// lib/api/permissions/types.ts
export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface Permission {
  id: number;
  name: string;
  route: string;
  method: HttpMethod;
  superuser_only: boolean;
  groups: Group[];
}

export interface PermissionCreate {
  name: string;
  route: string;
  method: HttpMethod;
  superuser_only?: boolean;
}

export interface PermissionUpdate {
  name?: string;
  route?: string;
  method?: HttpMethod;
  superuser_only?: boolean;
}

// ---------------- Pagination ----------------
export interface ListPermissionsParams {
  skip?: number;
  limit?: number;
  search?: string; // البحث بالنص على الاسم أو المسار
  method?: HttpMethod; // فلترة حسب الميثود
  superuser_only?: boolean; // فلترة الصلاحيات الخاصة بالسوبر يوزر
  sort_by?: "name" | "route" | "method" | "id";
  sort_order?: "asc" | "desc";
}

export interface PaginatedPermissions {
  data: Permission[];
  pagination: {
    skip: number;
    limit: number;
    total_count: number;
  };
}
export type SettingType = "string" | "int" | "bool" | "json";

export interface Setting extends BaseEntity {
  key: string;
  value: string | null;
  type: SettingType;
  description?: string | null;
}

export interface SettingsBulkUpsertItem {
  key: string;
  value?: string | null;
  type?: SettingType;
  description?: string | null;
}

export interface SettingsBulkUpsertPayload {
  settings: SettingsBulkUpsertItem[];
}

export interface ListSettingsParams {
  skip?: number;
  limit?: number;
  search?: string;
  key?: string;
  type?: SettingType;
  sort_by?: "id" | "key" | "type";
  sort_order?: "asc" | "desc";
}

export interface PaginatedSettings {
  data: Setting[];
  pagination: {
    skip: number;
    limit: number;
    total_count: number;
  };
}

// lib/api/types.ts

export interface SettingRead {
  id: number; // معرف الإعداد
  key: string; // المفتاح الفريد
  value: string | null; // القيمة
  type: "string" | "int" | "bool" | "json"; // نوع القيمة
  description: string | null; // الوصف
  created_at: string; // تاريخ الإنشاء ISO
  updated_at: string; // تاريخ آخر تحديث ISO
}
