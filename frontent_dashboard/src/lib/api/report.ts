// lib/api/reports.ts
import { fetcher } from "./fetcher";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://127.0.0.1:8000";

export async function getReport(
  name: string,
  params?: Record<string, any>
): Promise<any> {
  // نبني الـ URL
  const url = new URL(`${API_BASE}/reports/${name}`);

  // لو فيه معاملات إضافية (اختيارية)
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null)
        url.searchParams.append(key, String(value));
    });
  }

  return fetcher<any>(url.toString(), { method: "GET" });
}
