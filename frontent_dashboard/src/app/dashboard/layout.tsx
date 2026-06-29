"use client";

import React, { useState, useEffect } from "react";
import NavbarWithSidebar from "@/components/NavbarWithSidebar";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import Cookies from "js-cookie";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const { logout } = useAuth();
  const router = useRouter();
  const { user, loading } = useAuth();

  // ✅ تحميل الخلفية مرة واحدة
  useEffect(() => {
    const img = new Image();
    img.src = "/images/fond.png";
    img.onload = () => setLoaded(true);
  }, []);
  const handleLogout = async () => {
    try {
      await logout();
      Cookies.remove("access_token");
    } catch {
      // تجاهل الخطأ — نُعيد التوجيه في كل الأحوال
    } finally {
      router.push("/login");
    }
  };
  useEffect(() => {
    // انتظر حتى يتم تحميل حالة المصادقة أولاً
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [user, loading, router]);

  return (
    <div className="relative min-h-screen flex flex-col overflow-hidden bg-linear-to-br from-black via-green-800 to-black text-white ">
      {/* ✅ خلفية موحدة */}

      <div
        className="pointer-events-none absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />

      {/* ✅ المحتوى */}
      <div className="relative z-10 flex flex-col min-h-screen mb-4">
        {/* 🔹 Navbar */}
        <NavbarWithSidebar
          isSidebarOpen={isSidebarOpen}
          setIsSidebarOpen={setIsSidebarOpen}
          activeMenu={activeMenu}
          setActiveMenu={setActiveMenu}
          onLogout={handleLogout}
        />

        {/* 🔹 Children (محتوى الصفحة) */}
        <main className="flex-1 p-6 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
///new_layout
