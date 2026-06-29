import { fetcher } from "./fetcher";
import {
  Group,
  GroupCreate,
  GroupUpdate,
  User,
  Resource,
  PaginatedResponse,
  ListGroupsParams,
  GroupRead, UserUpdate
} from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://127.0.0.1:8000";

export async function getGroups(params: ListGroupsParams): Promise<PaginatedResponse<GroupRead>> {
  const query = new URLSearchParams(params as any).toString();
  return fetcher(`${API_BASE}/groups?${query}`);
}

// -------------------- LIST GROUPS --------------------
export async function fetchGroups(): Promise<GroupRead[]> {
  return fetcher(`${API_BASE}/groups`);
}

// -------------------- GET SINGLE GROUP --------------------
export async function fetchGroup(id: number): Promise<Group> {
  return fetcher(`${API_BASE}/groups/${id}`);
}

// -------------------- CREATE GROUP --------------------
export async function createGroup(payload: GroupCreate): Promise<Group> {
  return fetcher(`${API_BASE}/groups`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// -------------------- UPDATE GROUP --------------------
// export async function updateGroup(id: number, payload: GroupUpdate): Promise<Group> {
//   if (!payload) throw new Error("Payload cannot be null");
//   return fetcher(`${API_BASE}/groups/${id}`, {
//     method: "PUT",
//     headers: {
//       "Content-Type": "application/json",
//     },
//     body: JSON.stringify(payload),
//   });
// }
export async function updateGroup(id: number, payload: GroupUpdate): Promise<Group> {
  // نستخدم Object.entries لتجنب مشاكل key الديناميكي
  const cleanPayload: Partial<GroupUpdate> = Object.fromEntries(
    Object.entries(payload).filter(([_, value]) => value !== undefined)
  ) as Partial<GroupUpdate>;

  const response = await fetch(`${API_BASE}/groups/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(cleanPayload),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.detail || "Failed to update user");
  }

  return response.json();
}

// -------------------- DELETE GROUP --------------------
export async function deleteGroup(id: number): Promise<{ detail: string }> {
  return fetcher(`${API_BASE}/groups/${id}`, { method: "DELETE" });
}

// -------------------- GROUP USERS --------------------
export async function fetchGroupUsers(id: number): Promise<User[]> {
  return fetcher(`${API_BASE}/groups/${id}/users`);
}

// -------------------- GROUP RESOURCES --------------------
export async function fetchGroupResources(id: number): Promise<Resource[]> {
  return fetcher(`${API_BASE}/groups/${id}/resources`);
}
