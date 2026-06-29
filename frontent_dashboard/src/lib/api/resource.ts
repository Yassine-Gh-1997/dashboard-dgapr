import { fetcher } from "./fetcher";
import { Resource } from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://127.0.0.1:8000";

// ---------------- Fetch list of resources ----------------
export async function fetchResources(
  params: { skip?: number; limit?: number } = {}
): Promise<Resource[]> {
  const query = new URLSearchParams();
  if (params.skip  !== undefined) query.append("skip",  params.skip.toString());
  if (params.limit !== undefined) query.append("limit", params.limit.toString());

  return fetcher<Resource[]>(`${API_BASE}/resources?${query.toString()}`, {
    method: "GET",
    credentials: "include",
  });
}

// ---------------- Fetch single resource ----------------
export async function fetchResource(id: number): Promise<Resource> {
  return fetcher<Resource>(`${API_BASE}/resources/${id}`, {
    method: "GET",
    credentials: "include",
  });
}