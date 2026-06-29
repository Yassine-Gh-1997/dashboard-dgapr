"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { Users, PlusCircle } from "lucide-react";

import { useGroups, useDeleteGroup } from "@/hooks/useGroups";
import GroupTable from "@/components/groups/GroupTable";
import Pagination from "@/components/ui/Pagination";
import SearchSortControls from "@/components/ui/SearchSortControls";
import { FixedBackground } from "@/components/ui/floatingOrb";
import { ListGroupsParams } from "@/lib/api/types";
import { CustomPageHeader } from "@/components/ui/headings";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Toast } from "@/components/ui/toast"; // 👈 جديد
import { useRouter } from "next/navigation";
import { PermissionGate } from "@/components/auth/PermissionGate";
import { PERMISSIONS } from "@/lib/permissions";
import { withPermission } from "@/components/auth/withPermission";

type SortBy = Exclude<ListGroupsParams["sort_by"], undefined>;

const THEME = {
  glass: "bg-white/10 backdrop-blur-xl border border-white/20",
  btnPrimary:
    "flex items-center gap-2 px-5 py-2.5 rounded-xl " +
    "bg-green-500 hover:bg-green-600 " +
    "text-white font-semibold shadow-lg transition-all duration-200 active:scale-95 text-sm",
} as const;

function GroupsPage() {
  const router = useRouter();

  const [skip, setSkip] = useState(0);
  const [limit] = useState(20);
  const [search, setSearch] = useState<string | undefined>(undefined);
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

  const { data, isLoading } = useGroups({
    skip,
    limit,
    search,
    sort_by,
    sort_order,
  });
  const deletem = useDeleteGroup();

  const handleDeleteRequest = (id: number) => setPendingDeleteId(id);
  const handleDeleteConfirm = async () => {
    if (pendingDeleteId === null) return;
    try {
      await deletem.mutateAsync(pendingDeleteId);
      showToast("تم حذف المجموعة بنجاح", "success"); // 👈
    } catch (err: any) {
      showToast(err?.message || "حدث خطأ أثناء حذف المجموعة", "error"); // 👈
    } finally {
      setPendingDeleteId(null);
    }
  };

  const sortOptions = [
    { label: "الرقم", value: "id" },
    { label: "الاسم", value: "name" },
  ] as const;

  return (
    <>
      <FixedBackground />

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

      <div
        dir="rtl"
        className="relative z-10 min-h-screen flex flex-col
                   w-full px-4 sm:px-6 lg:px-10 py-10 space-y-6"
      >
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

        <CustomPageHeader title="ادارة المجموعات" icon={Users} />

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
        >
          <PermissionGate permission={PERMISSIONS.CREATE_GROUPS}>
            <Link href="/dashboard/groups/new" className={THEME.btnPrimary}>
              <PlusCircle size={16} /> مجموعة جديدة
            </Link>
          </PermissionGate>
          <SearchSortControls
            initialSearch=""
            sortOptions={
              sortOptions as unknown as { label: string; value: SortBy }[]
            }
            onSearch={(q) => {
              setSearch(q || undefined);
              setSkip(0);
            }}
            onSortChange={(sb, so) => {
              setSortBy(sb);
              setSortOrder(so);
              setSkip(0);
            }}
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className={`${THEME.glass} rounded-2xl shadow-2xl overflow-hidden`}
        >
          <div className="px-5 py-3 border-b border-white/10">
            <p className="text-white/35 text-xs font-medium">
              {data?.pagination?.total_count ?? 0} مجموعة
            </p>
          </div>

          <div className="p-4">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                  className="w-8 h-8 rounded-full border-4 border-green-400 border-t-transparent"
                />
                <p className="text-white/35 text-sm">جارٍ التحميل...</p>
              </div>
            ) : (
              <>
                <PermissionGate permission={PERMISSIONS.VIEW_GROUPS}>
                  <GroupTable
                    groups={data?.data || []}
                    onDelete={handleDeleteRequest}
                  />
                </PermissionGate>

                <div className="mt-5">
                  <Pagination
                    skip={skip}
                    limit={limit}
                    total={data?.pagination?.total_count ?? 0}
                    onChange={(s) => setSkip(s)}
                  />
                </div>
              </>
            )}
          </div>
        </motion.div>
      </div>
    </>
  );
}

export default withPermission(GroupsPage, PERMISSIONS.VIEW_GROUPS);