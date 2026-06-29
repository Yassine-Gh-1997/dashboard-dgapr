import { fetcher } from "./fetcher";
import { LoginResponse, ChangePasswordRequest, User } from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://127.0.0.1:8000";

// -------------------- Get CSRF Token -------------------- //
export async function getCsrfToken(): Promise<string> {
  const res = await fetch(`${API_BASE}/auth/csrf`, {
    credentials: "include",
  });
  const data = await res.json();
  return data.csrf_token;
}

// -------------------- Login -------------------- //
export async function login(
  username: string,
  password: string
): Promise<LoginResponse> {
  const csrfToken = await getCsrfToken();

  return fetcher<LoginResponse>(`${API_BASE}/auth/token`, {
    method: "POST",
    body: new URLSearchParams({ username, password }),
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "X-CSRF-Token": csrfToken,
    },
    credentials: "include",
  });
}

// -------------------- Get Current User -------------------- //
export async function getCurrentUser(): Promise<User> {
  const csrfToken = await getCsrfToken();

  return fetcher<User>(`${API_BASE}/auth/current-user`, {
    method: "GET",
    headers: {
      "X-CSRF-Token": csrfToken,
    },
    credentials: "include",
  });
}

// -------------------- Reset Password (First Login) -------------------- //
export async function resetPasswordFirstLogin(
  data: ChangePasswordRequest
): Promise<string> {
  const csrfToken = await getCsrfToken();

  try {
    const res = await fetcher<{ detail: string }>(
      `${API_BASE}/auth/change-password-first-login`,
      {
        method: "POST",
        body: JSON.stringify(data),
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken,
        },
        credentials: "include",
      }
    );
    return res.detail;
  } catch (err: any) {
    const key = err?.response?.data?.detail || "PASSWORD_CHANGE_ERROR";
    throw new Error(key);
  }
}

// -------------------- Logout -------------------- //
export async function logout(): Promise<{ detail: string }> {
  const csrfToken = await getCsrfToken();

  return fetcher<{ detail: string }>(`${API_BASE}/auth/logout`, {
    method: "POST",
    headers: {
      "X-CSRF-Token": csrfToken,
    },
    credentials: "include",
  });
}

// ملاحظة: refreshToken لم تعد تُستدعى من auth.ts مباشرة
// الـ refresh يتم تلقائياً داخل fetcher.ts عند كل 401