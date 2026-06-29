// /src/context/ResourcesContext.tsx
"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from "react";
import dynamic from "next/dynamic";
import { resourcesGeneratedMap } from "./resources.generated";
import { getCurrentUser } from "@/lib/api/auth";
import type { User } from "@/lib/api/types";

type LazyComp = React.ComponentType<any>;
type Registry = Record<string, LazyComp>;

type ResourcesContextValue = {
  registry: Registry;
  loading: boolean;
  allowedUUIDs: string[];
  user?: User;
};

const ResourcesContext = createContext<ResourcesContextValue | undefined>(
  undefined
);

// فك ترميز JWT (Base64URL) بأمان
function decodeJwt(token: string): any | null {
  try {
    const base64Url = token.split(".")[1];
    if (!base64Url) return null;
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

export const ResourcesProvider = ({ children }: { children: ReactNode }) => {
  const [allowedUUIDs, setAllowedUUIDs] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [user, setUser] = useState<User | undefined>(undefined);

  // إنشاء registry ديناميكي باستخدام next/dynamic
  const registry: Registry = useMemo(() => {
    const r: Registry = {};
    allowedUUIDs.forEach((uuid) => {
      const importPath = resourcesGeneratedMap[uuid];
      if (importPath) {
        r[uuid] = dynamic(() => import(/* @vite-ignore */ importPath), {
          ssr: false,
        });
      }
    });
    return r;
  }, [allowedUUIDs]);

  useEffect(() => {
    let mounted = true;

    async function init() {
      try {
        let list: string[] = [];

        // 1) حاول الحصول على المستخدم الحالي من الـ API
        try {
          const currentUser = await getCurrentUser();
          if (!mounted) return;
          setUser(currentUser);
          if (Array.isArray(currentUser.allowed_resources)) {
            list = currentUser.allowed_resources;
          }
        } catch {
          // إذا فشل، fallback على JWT المخزن في الكوكيز أو localStorage
          let token: string | null = null;

          if (typeof window !== "undefined") {
            token =
              localStorage.getItem("access_token") ||
              localStorage.getItem("token") ||
              document.cookie
                .split("; ")
                .find((row) => row.startsWith("access_token="))
                ?.split("=")[1] ||
              null;
          }

          if (token) {
            const payload = decodeJwt(token);
            if (payload && Array.isArray(payload.resources)) {
              list = payload.resources;
            }
          }
        }

        // 2) تحديث state بالموارد المسموح بها
        if (mounted) setAllowedUUIDs(list);
      } catch (e) {
        console.error("ResourcesProvider init error:", e);
        if (mounted) setAllowedUUIDs([]);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    init();
    return () => {
      mounted = false;
    };
  }, []);

  const value = { registry, loading, allowedUUIDs, user };
  return (
    <ResourcesContext.Provider value={value}>
      {children}
    </ResourcesContext.Provider>
  );
};

export function useResourcesContext() {
  const ctx = useContext(ResourcesContext);
  if (!ctx)
    throw new Error(
      "useResourcesContext must be used inside ResourcesProvider"
    );
  return ctx;
}
