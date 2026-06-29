"use client";

import React, { useState, useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Users, UserPlus } from "lucide-react";
import Link from "next/link";
import { useUsers, useDeleteUser } from "@/hooks/useUsers";
import UserTable from "@/components/users/UserTable";
import Pagination from "@/components/ui/Pagination";
import SearchSortControls from "@/components/ui/SearchSortControls";
import { CustomPageHeader, PageHeader } from "@/components/ui/headings";
import { GlassCard } from "@/components/ui/card";
import { LoadingSpinner } from "@/components/ui/loading";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Toast } from "@/components/ui/toast"; // 👈 جديد
import { useRouter } from "next/navigation";
import { PermissionGate } from "@/components/auth/PermissionGate";
import { withPermission } from "@/components/auth/withPermission";
import { PERMISSIONS } from "@/lib/permissions";

const THEME = {
  titleIcon: "text-green-400",
  addBtn: "bg-green-500 hover:bg-green-600 text-white",
  card: "bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl",
  spinner: "border-green-400 border-t-transparent",
} as const;

const sortOptions = [
  { label: "الرقم", value: "id" },
  { label: "الاسم الكامل", value: "full_name" },
  { label: "الإيميل", value: "email" },
  { label: "اللغة", value: "language" },
  { label: "الحالة", value: "is_active" },
] as const;

type SortBy = (typeof sortOptions)[number]["value"];

function filterUsers(users: any[], query: string): any[] {
  if (!query.trim()) return users;
  const q = query.trim().toLowerCase();
  return users.filter((user) => {
    const searchableFields = [
      String(user.id ?? ""),
      String(user.full_name ?? "").toLowerCase(),
      String(user.email ?? "").toLowerCase(),
      String(user.language ?? "").toLowerCase(),
      user.is_active ? "نشط active" : "غير نشط inactive",
      (user.groups ?? [])
        .map((g: any) => g.name)
        .join(" ")
        .toLowerCase(),
    ];
    return searchableFields.some((field) => field.includes(q));
  });
}

function UsersPage() {
  const router = useRouter();

  const [skip, setSkip] = useState(0);
  const [limit] = useState(20);
  const [search, setSearch] = useState("");
  const [sort_by, setSortBy] = useState<SortBy>("id");
  const [sort_order, setSortOrder] = useState<"asc" | "desc">("asc");
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);

  // 👇 حالة التوست
  const [toast, setToast] = useState<{
    msg: string;
    type: "success" | "error";
  } | null>(null);
  const showToast = (msg: string, type: "success" | "error") =>
    setToast({ msg, type });

  const { data, isLoading, refetch } = useUsers({
    skip,
    limit,
    search: search.length >= 2 ? search : undefined,
    sort_by,
    sort_order,
  });

  const deletem = useDeleteUser();
  const handleDelete = (id: number) => {
    setPendingDeleteId(id);
  };

  const handleDeleteConfirm = async () => {
    if (pendingDeleteId === null) return;
    try {
      await deletem.mutateAsync(pendingDeleteId);
      showToast("تم حذف المستخدم بنجاح", "success"); // 👈
      refetch();
    } catch (err: any) {
      showToast(err?.message || "حدث خطأ أثناء حذف المستخدم", "error"); // 👈
    } finally {
      setPendingDeleteId(null);
    }
  };

  const filteredUsers = useMemo(
    () => filterUsers(data?.data ?? [], search),
    [data?.data, search],
  );

  return (
    <div
      dir="rtl"
      className="relative z-10 flex flex-col w-full px-4 sm:px-6 lg:px-10 py-8 space-y-6"
    >
      {/* 👇 عرض التوست */}
      <AnimatePresence>
        {toast && (
          <Toast msg={toast.msg} type={toast.type} onDone={() => setToast(null)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {pendingDeleteId !== null && (
          <ConfirmDialog
            onConfirm={handleDeleteConfirm}
            onCancel={() => setPendingDeleteId(null)}
          />
        )}
      </AnimatePresence>

      {/* ── زر العودة ── */}
      <div className="flex justify-start">
        <button
          onClick={() => router.back()}
          className="group flex items-center gap-2"
        >
          <div
            className="flex h-9 w-9 items-center justify-center rounded-full
                          border border-green-600/30 bg-white/5 backdrop-blur-sm
                          transition-all group-hover:border-green-400/60 group-hover:bg-green-900/40"
          >
            <svg
              className="h-4 w-4 text-green-400"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z"
                clipRule="evenodd"
              />
            </svg>
          </div>
          <span className="text-sm font-medium text-green-400/70 group-hover:text-green-300 transition-colors">
            العودة
          </span>
        </button>
      </div>

      <CustomPageHeader icon={Users} title="إدارة المستخدمين" />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1, ease: "easeOut" }}
        className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
      >
        <PermissionGate permission={PERMISSIONS.CREATE_USER}>
          <Link
            href="/dashboard/users/new"
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm shadow-lg transition-all hover:scale-105 active:scale-95 ${THEME.addBtn}`}
          >
            <UserPlus className="w-4 h-4" />
            مستخدم جديد
          </Link>
        </PermissionGate>
        <SearchSortControls
          initialSearch=""
          sortOptions={
            sortOptions as unknown as { label: string; value: SortBy }[]
          }
          onSearch={(q) => {
            setSearch(q);
            setSkip(0);
          }}
          onSortChange={(sb, so) => {
            setSortBy(sb);
            setSortOrder(so);
            setSkip(0);
          }}
        />
      </motion.div>

      <GlassCard>
        {isLoading ? (
          <LoadingSpinner />
        ) : (
          <div className="w-full overflow-x-auto">
            <UserTable
              users={filteredUsers}
              onDelete={handleDelete}
              onAssignGroups={(id) => alert("فتح نموذج تعيين المجموعات")}
            />

            {search && (
              <p className="text-white/30 text-xs text-right mt-3 px-1">
                {filteredUsers.length} نتيجة من {data?.data?.length ?? 0} سجل في
                هذه الصفحة
              </p>
            )}

            <div className="mt-4">
              <Pagination
                skip={skip}
                limit={limit}
                total={data?.pagination?.total_count ?? 0}
                onChange={(s) => setSkip(s)}
              />
            </div>
          </div>
        )}
      </GlassCard>
    </div>
  );
}

export default UsersPage;