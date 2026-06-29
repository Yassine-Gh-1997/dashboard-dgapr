// src/hooks/useProtectedRoute.ts
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

type ProtectedRouteOptions = {
  redirectToLogin?: string;
  redirectToProfile?: string;
  redirectToDashboard?: string;
};

export function useProtectedRoute(options?: ProtectedRouteOptions) {
  const { redirectToLogin = "/login", redirectToProfile = "/profile", redirectToDashboard = "/dashboard" } = options || {};
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.push(redirectToLogin);
    } else if (user.must_change_password) {
      router.push(redirectToProfile);
    } else {
      router.push(redirectToDashboard);
    }
  }, [user, loading, router, redirectToLogin, redirectToProfile, redirectToDashboard]);

  return { user, loading };
}
