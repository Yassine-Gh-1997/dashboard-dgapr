import { fetcher } from "./fetcher";
import { Setting, SettingsBulkUpsertPayload } from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://127.0.0.1:8000";

// ---------------- List Settings ----------------
export async function listSettings(params?: { search?: string; type?: string }) {
  const query = new URLSearchParams();
  if (params?.search) query.append("search", params.search);
  if (params?.type)   query.append("type",   params.type);

  return fetcher<Setting[]>(`${API_BASE}/settings/?${query.toString()}`, {
    method: "GET",
    credentials: "include",
  });
}

// ---------------- Get Single Setting ----------------
export async function getSetting(id: number): Promise<Setting> {
  return fetcher<Setting>(`${API_BASE}/settings/${id}`, {
    method: "GET",
    credentials: "include",
  });
}

// ---------------- Create Setting ----------------
export async function createSetting(data: Partial<Setting>): Promise<Setting> {
  return fetcher<Setting>(`${API_BASE}/settings/`, {
    method: "POST",
    body: JSON.stringify(data),
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });
}

// ---------------- Update Setting ----------------
export async function updateSetting(id: number, data: Partial<Setting>): Promise<Setting> {
  return fetcher<Setting>(`${API_BASE}/settings/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });
}

// ---------------- Delete Setting ----------------
export async function deleteSetting(id: number): Promise<{ detail: string }> {
  return fetcher<{ detail: string }>(`${API_BASE}/settings/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
}

// ---------------- Bulk Upsert ----------------
export async function bulkUpsertSettings(payload: SettingsBulkUpsertPayload): Promise<Setting[]> {
  return fetcher<Setting[]>(`${API_BASE}/settings/bulk_upsert`, {
    method: "POST",
    body: JSON.stringify(payload),
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });
}