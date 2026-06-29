import { fetcher } from "./fetcher";
import {
  User,
  UserCreate,
  UserUpdate,
  PaginatedResponse,
  ChangePasswordRequest,
  Group,
  LanguageEnum,
} from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://127.0.0.1:8000";

// -------------------- Params Types --------------------
export interface ListUsersParams {
  skip?: number;
  limit?: number;
  search?: string;
  sort_by?: "id" | "full_name" | "email" | "language" | "is_active";
  sort_order?: "asc" | "desc";
}

// -------------------- GET Users (Paginated) --------------------
export async function fetchUsers(
  params: ListUsersParams
): Promise<PaginatedResponse<User>> {
  const query = new URLSearchParams();
  query.append("skip",       (params.skip  ?? 0).toString());
  query.append("limit",      (params.limit ?? 20).toString());
  query.append("sort_by",    params.sort_by    ?? "id");
  query.append("sort_order", params.sort_order ?? "asc");
  if (params.search) query.append("search", params.search);

  return fetcher(`${API_BASE}/users?${query.toString()}`);
}

// -------------------- GET One User --------------------
export async function fetchUser(id: number): Promise<User> {
  return fetcher(`${API_BASE}/users/${id}`);
}

// -------------------- CREATE User --------------------
export async function createUser(payload: UserCreate): Promise<User> {
  // نُرسل كل الحقول المطلوبة في UserCreate بدون حذف أي منها
  const body: UserCreate = {
    full_name:        payload.full_name,
    email:            payload.email,
    password:         payload.password,
    language:         payload.language as LanguageEnum,
    account_type:     payload.account_type,               // ← كان مفقوداً
    is_active:        payload.is_active        ?? true,
    is_superuser:     payload.is_superuser     ?? false,
    groups:           payload.groups           ?? [],
    dashboard_path:   payload.dashboard_path   ?? null,   // ← كان مفقوداً
    etablisement_id:  payload.etablisement_id  ?? null,   // ← كان مفقوداً
  };

  return fetcher(`${API_BASE}/users`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

// -------------------- UPDATE User --------------------
export async function updateUser(id: number, payload: UserUpdate): Promise<User> {
  // حذف الحقول undefined فقط (نبقي null لأنه قيمة مقصودة)
  const cleanPayload = Object.fromEntries(
    Object.entries(payload).filter(([_, v]) => v !== undefined)
  ) as Partial<UserUpdate>;

  return fetcher(`${API_BASE}/users/${id}`, {
    method: "PATCH",
    body: JSON.stringify(cleanPayload),
  });
}

// -------------------- DELETE User --------------------
export async function deleteUser(id: number): Promise<{ detail: string }> {
  return fetcher(`${API_BASE}/users/${id}`, { method: "DELETE" });
}

// -------------------- CHANGE PASSWORD --------------------
export async function changePassword(
  id: number,
  payload: ChangePasswordRequest
): Promise<{ detail_key: string }> {
  return fetcher(`${API_BASE}/users/${id}/change-password`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// -------------------- ASSIGN GROUPS --------------------
export async function assignGroups(
  id: number,
  groups: number[]
): Promise<Group[]> {
  return fetcher(`${API_BASE}/users/${id}/groups`, {
    method: "POST",
    body: JSON.stringify({ group_ids: groups }),
  });
}