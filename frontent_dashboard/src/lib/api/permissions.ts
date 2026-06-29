import { fetcher } from "./fetcher";
import { Permission, PermissionCreate, PermissionUpdate, PaginatedPermissions,GroupRead } from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://127.0.0.1:8000";

// -------------------- List Permissions -------------------- //
export async function listPermissions(params?: {
  skip?: number;
  limit?: number;
  search?: string;
  method?: string;
  superuser_only?: boolean;
}): Promise<PaginatedPermissions> {
  const query = new URLSearchParams();
  if (params?.skip !== undefined) query.append("skip", params.skip.toString());
  if (params?.limit !== undefined) query.append("limit", params.limit.toString());
  if (params?.search) query.append("search", params.search);
  if (params?.method) query.append("method", params.method);
  if (params?.superuser_only !== undefined) query.append("superuser_only", params.superuser_only.toString());

  const res = await fetcher<PaginatedPermissions>(`${API_BASE}/permissions/?${query.toString()}`);
  return res;
}

// -------------------- Create Permission -------------------- //
export async function createPermission(payload: PermissionCreate): Promise<Permission> {
  const res = await fetcher<Permission>(`${API_BASE}/permissions/`, {
    method: "POST",
    body: JSON.stringify(payload),
    headers: { "Content-Type": "application/json" },
  });
  return res;
}

// -------------------- Update Permission -------------------- //
export async function updatePermission(id: number, payload: PermissionUpdate): Promise<Permission> {
  const res = await fetcher<Permission>(`${API_BASE}/permissions/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
    headers: { "Content-Type": "application/json" },
  });
  return res;
}

// -------------------- Delete Permission -------------------- //
export async function deletePermission(id: number): Promise<{ id: number; detail: string }> {
  console.log("Deleted id:", id);
  await fetcher(`${API_BASE}/permissions/${id}`, { method: "DELETE" });
  return { id, detail: "Permission deleted successfully" };
}

// -------------------- Get Permission Groups -------------------- //
export async function getPermissionGroups(permissionId: number) {
  const res = await fetcher<GroupRead[]>(`${API_BASE}/permissions/${permissionId}/groups`);
  return res;
}
