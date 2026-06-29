import { fetcher } from "../fetcher";
import {
  DatabaseOut,
  DatabaseCreate,
  DatabaseUpdate,
  QueryOut,

  QueryCreate,
  QueryUpdate,
  PaginatedResponse,
} from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://127.0.0.1:8000";

// -------------------- Databases --------------------
export async function fetchDatabases(params?: {
  skip?: number;
  limit?: number;
  search?: string;
  sort_by?: string;
  sort_order?: "asc" | "desc";
}): Promise<PaginatedResponse<DatabaseOut>> {
  const query = new URLSearchParams({
    skip: (params?.skip ?? 0).toString(),
    limit: (params?.limit ?? 50).toString(),
    sort_by: params?.sort_by ?? "id",
    sort_order: params?.sort_order ?? "asc",
  });
  if (params?.search) query.append("search", params.search);
  return fetcher(`${API_BASE}/databases?${query.toString()}`);
}

export async function fetchDatabase(id: number): Promise<DatabaseOut> {
  return fetcher(`${API_BASE}/databases/${id}`);
}

export async function createDatabase(payload: DatabaseCreate): Promise<DatabaseOut> {
  return fetcher(`${API_BASE}/databases`, { method: "POST", body: JSON.stringify(payload) });
}

export async function updateDatabase(id: number, payload: DatabaseUpdate): Promise<DatabaseOut> {
  return fetcher(`${API_BASE}/databases/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
}

export async function deleteDatabase(id: number): Promise<void> {
  return fetcher(`${API_BASE}/databases/${id}`, { method: "DELETE" });
}

// -------------------- Queries --------------------
export async function fetchQueries(params: {
  db_id?: number;
  skip?: number;
  limit?: number;
  search?: string;
  sort_by?: string;
  sort_order?: string;
}): Promise<PaginatedResponse<QueryOut>> {
  const url = new URL(`${API_BASE}/queries`);
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") {
      url.searchParams.append(k, String(v));
    }
  });
  return fetcher(url.toString());
}
export async function createQuery(payload: QueryCreate): Promise<QueryOut> {
  return fetcher(`${API_BASE}/queries`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateQuery(id: number, payload: QueryUpdate): Promise<QueryOut> {
  return fetcher(`${API_BASE}/queries/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function deleteQuery(id: number): Promise<void> {
  return fetcher(`${API_BASE}/queries/${id}`, {
    method: "DELETE",
  });
}