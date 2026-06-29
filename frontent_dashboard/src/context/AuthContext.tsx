"use client";
import {
  createContext,
  useContext,
  useEffect,
  useCallback,
  useState,
  ReactNode,
} from "react";
import Cookies from "js-cookie";
import { User, LoginResponse, ChangePasswordRequest } from "@/lib/api/types";
import * as authApi from "@/lib/api/auth";

const USER_STORAGE_KEY = "auth_user";

interface AuthContextProps {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  resetPasswordFirstLogin: (
    oldPassword: string,
    newPassword: string,
  ) => Promise<void>;
  hasPermission: (permissionName: string) => boolean;
}

const AuthContext = createContext<AuthContextProps | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // ─────────────────────────────────────────────
  //  دالة تسجيل الخروج (مشتركة بين logout اليدوي
  //  وحدث auth:logout الصادر من fetcher)
  // ─────────────────────────────────────────────
  const clearSession = useCallback(() => {
    Cookies.remove("access_token");
    localStorage.removeItem(USER_STORAGE_KEY);
    setUser(null);
  }, []);

  // ─────────────────────────────────────────────
  //  الاستماع لحدث auth:logout من fetcher
  //  يُطلَق عندما يفشل الـ refresh تلقائياً
  // ─────────────────────────────────────────────
  useEffect(() => {
    window.addEventListener("auth:logout", clearSession);
    return () => window.removeEventListener("auth:logout", clearSession);
  }, [clearSession]);

  // ─────────────────────────────────────────────
  //  تحقق من الجلسة عند تحميل التطبيق
  // ─────────────────────────────────────────────
  useEffect(() => {
    const fetchUser = async () => {
      // 1. قراءة الكاش فوراً لمنع الوميض
      try {
        const localUser = localStorage.getItem(USER_STORAGE_KEY);
        if (localUser) setUser(JSON.parse(localUser) as User);
      } catch (e) {
        console.error("LocalStorage read error", e);
      }

      // 2. لا توكن → لا داعي لاستدعاء الباكند
      const token = Cookies.get("access_token");
      if (!token) {
        setLoading(false);
        return;
      }

      // 3. تحقق من صحة الجلسة
      // fetcher سيتولى تلقائياً:
      //   - 401 → refresh → retry
      //   - refresh فاشل → يُطلق auth:logout → clearSession
      try {
        const currentUser = await authApi.getCurrentUser();
        setUser(currentUser);
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(currentUser));
      } catch (err: any) {
        const status = err?.response?.status;

        if (status === 403) {
          // محظور صراحةً → أخرج فوراً
          clearSession();
        }
        // 401 تم معالجته داخل fetcher (refresh أو auth:logout)
        // 404 / 500 / network → نبقي الكاش حياً
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [clearSession]);

  // ─────────────────────────────────────────────
  //  فحص الصلاحيات
  // ─────────────────────────────────────────────
  const hasPermission = useCallback(
    (permissionName: string): boolean => {
      if (!user) return false;
      if (user.is_superuser) return true;
      if (!user.permissions) return false;
      return user.permissions.includes(permissionName);
    },
    [user],
  );

  // ─────────────────────────────────────────────
  //  تسجيل الدخول
  // ─────────────────────────────────────────────
  const login = async (email: string, password: string) => {
    // loading يُدار داخل مكون الـ Login فقط، وليس هنا
    const res: LoginResponse = await authApi.login(email, password);

    Cookies.set("access_token", res.access_token, {
      expires: 7,
      sameSite: "lax",
      secure: false,
      path: "/",
    });

    const { access_token, ...userData } = res;
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(userData));
    setUser(userData);
    
  };

  // ─────────────────────────────────────────────
  //  تسجيل الخروج اليدوي
  // ─────────────────────────────────────────────
  const logout = async () => {
    try {
      await authApi.logout();
    } catch (err) {
      console.error("Logout API call failed", err);
    } finally {
      clearSession();
    }
  };

  // ─────────────────────────────────────────────
  //  تغيير كلمة المرور (أول دخول)
  // ─────────────────────────────────────────────
  const resetPasswordFirstLogin = async (
    oldPassword: string,
    newPassword: string,
  ) => {
    if (!user) throw new Error("No user logged in");

    await authApi.resetPasswordFirstLogin({
      old_password: oldPassword,
      new_password: newPassword,
    });

  /*   const updatedUser = { ...user, must_change_password: false };
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updatedUser));
    setUser(updatedUser); */
    clearSession();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        logout,
        resetPasswordFirstLogin,
        hasPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
};