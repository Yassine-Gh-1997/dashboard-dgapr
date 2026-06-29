import Cookies from "js-cookie";

// ─────────────────────────────────────────────
//  حالة الـ refresh المشتركة (singleton)
// ─────────────────────────────────────────────
let isRefreshing = false;

// قائمة الطلبات المعلقة أثناء تجديد التوكن
type QueueItem = {
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
};
let failedQueue: QueueItem[] = [];

// ─────────────────────────────────────────────
//  معالجة القائمة بعد انتهاء الـ refresh
// ─────────────────────────────────────────────
function processQueue(error: unknown, token: string | null) {
  failedQueue.forEach((item) => {
    if (error || !token) {
      item.reject(error);
    } else {
      item.resolve(token);
    }
  });
  failedQueue = [];
}

// ─────────────────────────────────────────────
//  دالة تجديد التوكن الخام (بدون استخدام fetcher
//  لتجنب الـ circular dependency)
// ─────────────────────────────────────────────
const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://127.0.0.1:8000";

async function doRefresh(): Promise<string> {
  // جلب CSRF أولاً
  const csrfRes = await fetch(`${API_BASE}/auth/csrf`, {
    credentials: "include",
  });
  const { csrf_token } = await csrfRes.json();

  const res = await fetch(`${API_BASE}/auth/refresh`, {
    method: "POST",
    credentials: "include",
    headers: { "X-CSRF-Token": csrf_token },
  });

  if (!res.ok) {
    // الـ refresh فشل → أخرج المستخدم
    throw new Error("REFRESH_FAILED");
  }

  const data = await res.json();
  const newToken: string = data.access_token;

  // حفظ التوكن الجديد في الكوكيز
  Cookies.set("access_token", newToken, {
    expires: 7,
    sameSite: "lax",
    secure: false,
    path: "/",
  });

  return newToken;
}

// ─────────────────────────────────────────────
//  الـ fetcher الرئيسي
// ─────────────────────────────────────────────
export async function fetcher<T>(
  url: string,
  options?: RequestInit,
): Promise<T> {
  // دمج الـ headers مع الـ Content-Type الافتراضي
  const makeHeaders = (): HeadersInit => ({
    "Content-Type": "application/json",
    ...(options?.headers || {}),
  });

  // الطلب الأول
  const res = await fetch(url, {
    ...options,
    credentials: "include",
    headers: makeHeaders(),
  });

  // ─── 401 → حاول تجديد التوكن ───────────────
  if (res.status === 401) {
    // إذا كان الـ refresh جارٍ، أضف هذا الطلب للقائمة وانتظر
    if (isRefreshing) {
      return new Promise<T>((resolve, reject) => {
        failedQueue.push({
          resolve: async () => {
            try {
              // أعِد تنفيذ الطلب الأصلي بعد نجاح الـ refresh
              const retried = await fetch(url, {
                ...options,
                credentials: "include",
                headers: makeHeaders(),
              });
              resolve(await parseResponse<T>(retried));
            } catch (e) {
              reject(e);
            }
          },
          reject,
        });
      });
    }

    // أول طلب يكتشف الـ 401 → يتولى الـ refresh
    isRefreshing = true;

    try {
      const newToken = await doRefresh();
      processQueue(null, newToken);

      // أعِد تنفيذ الطلب الأصلي بالتوكن الجديد
      const retried = await fetch(url, {
        ...options,
        credentials: "include",
        headers: makeHeaders(),
      });
      return parseResponse<T>(retried);
    } catch (refreshError) {
      processQueue(refreshError, null);

      // إطلاق حدث عالمي لتسجيل الخروج
      // AuthContext يستمع لهذا الحدث ويعمل logout
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("auth:logout"));
      }

      throw refreshError;
    } finally {
      isRefreshing = false;
    }
  }

  return parseResponse<T>(res);
}

// ─────────────────────────────────────────────
//  مساعد: تحليل الـ response وإلقاء الخطأ إن لزم
// ─────────────────────────────────────────────
async function parseResponse<T>(res: Response): Promise<T> {
  const text = await res.text();
  if (!text) return null as unknown as T;

  if (!res.ok) {
    let data: any;
    try {
      data = JSON.parse(text);
    } catch {
      data = { detail: text };
    }

    let message = "Unknown error";
    if (data.detail) {
      message =
        typeof data.detail === "string"
          ? data.detail
          : JSON.stringify(data.detail, null, 2);
    }

    const error = new Error(message) as any;
    error.response = { data, status: res.status };
    throw error;
  }

  return JSON.parse(text) as T;
}