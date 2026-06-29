"use client";



import React, { useState, useMemo } from "react";
import { AnimatePresence, motion }  from "framer-motion";
import Link                          from "next/link";
import { Database, PlusCircle }      from "lucide-react";
import { useRouter }                 from "next/navigation";

import { useDatabases, useDeleteDatabase } from "@/hooks/useDbQueries";
import { DatabaseOut }               from "@/lib/api/db_queries/types";
import Pagination                    from "@/components/ui/Pagination";
import SearchSortControls            from "@/components/ui/SearchSortControls";
import { CustomPageHeader }          from "@/components/ui/headings";
import { LoadingSpinner }            from "@/components/ui/loading";
import { GlassCard }                 from "@/components/ui/card";
import { ConfirmDialog }             from "@/components/ui/dialog";

// ① مكوّن الجدول المُستخرج
import DatabaseTable                 from "@/components/databases/DatabaseTable";

// ② أدوات الصلاحيات
import { PermissionGate }            from "@/components/auth/PermissionGate";
import { withPermission }            from "@/components/auth/withPermission";
import { PERMISSIONS }               from "@/lib/permissions";

const THEME = {
  addBtn: "bg-green-500 hover:bg-green-600 text-white",
} as const;

const sortOptions = [
  { label: "الرقم",            value: "id"          },
  { label: "الاسم",             value: "alias"       },
  { label: "عدد الاستعلامات",   value: "query_count" },
] as const;
type SortBy = (typeof sortOptions)[number]["value"];


function DatabasesPage() {
  const router = useRouter();

  const [skip, setSkip]           = useState(0);
  const [limit]                   = useState(20);
  const [search, setSearch]       = useState("");
  const [sort_by, setSortBy]      = useState<SortBy>("id");
  const [sort_order, setSortOrder]= useState<"asc" | "desc">("asc");
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);

  const { data, isLoading, refetch } = useDatabases({
    skip, limit,
    search: search.length >= 2 ? search : undefined,
    sort_by, sort_order,
  });

  const deleteDb = useDeleteDatabase();

  const handleDelete = (id: number) => setPendingDeleteId(id);

  const handleDeleteConfirm = async () => {
    if (pendingDeleteId === null) return;
    await deleteDb.mutateAsync(pendingDeleteId);
    setPendingDeleteId(null);
    refetch();
  };

  const filteredData = useMemo(() => {
    if (!search.trim() || !data?.data) return data?.data ?? [];
    const q = search.toLowerCase();
    return data.data.filter((db: DatabaseOut) =>
      [String(db.id), db.alias.toLowerCase(), String(db.query_count)].some((f) => f.includes(q))
    );
  }, [data?.data, search]);

  return (
    <div dir="rtl" className="relative z-10 flex flex-col w-full px-4 sm:px-6 lg:px-10 py-8 space-y-6">

      <AnimatePresence>
        {pendingDeleteId !== null && (
          <ConfirmDialog
            onConfirm={handleDeleteConfirm}
            onCancel={() => setPendingDeleteId(null)}
          />
        )}
      </AnimatePresence>

      {/* زر العودة */}
      <div className="flex justify-start">
        <button onClick={() => router.back()} className="group flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-full
                          border border-green-600/30 bg-white/5 backdrop-blur-sm
                          transition-all group-hover:border-green-400/60 group-hover:bg-green-900/40">
            <svg className="h-4 w-4 text-green-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd"
                d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z"
                clipRule="evenodd" />
            </svg>
          </div>
          <span className="text-sm font-medium text-green-400/70 group-hover:text-green-300 transition-colors">
            العودة
          </span>
        </button>
      </div>

      {/* العنوان */}
      <CustomPageHeader icon={Database} title="قواعد البيانات" />

      {/* شريط الإجراءات */}
      <motion.div
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1, ease: "easeOut" }}
        className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
      >
        {/*
          ③ زر "قاعدة جديدة" — يظهر فقط لمن لديه CREATE_DATABASE
        */}
        <PermissionGate permission={PERMISSIONS.CREATE_DATABASE}>
          <Link
            href="/dashboard/databases/new"
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm shadow-lg transition-all hover:scale-105 active:scale-95 ${THEME.addBtn}`}
          >
            <PlusCircle className="w-4 h-4" />
            قاعدة جديدة
          </Link>
        </PermissionGate>

        <SearchSortControls
          initialSearch=""
          sortOptions={sortOptions as unknown as { label: string; value: SortBy }[]}
          onSearch={(q) => { setSearch(q); setSkip(0); }}
          onSortChange={(sb, so) => { setSortBy(sb); setSortOrder(so); setSkip(0); }}
        />
      </motion.div>

      {/* الجدول */}
      <GlassCard>
        {isLoading ? (
          <LoadingSpinner />
        ) : (
          <div className="w-full overflow-x-auto">
            {/* ① DatabaseTable — مكوّن مستقل */}
            <DatabaseTable databases={filteredData} onDelete={handleDelete} />

            {search && (
              <p className="text-white/25 text-xs text-right mt-3 px-1">
                {filteredData.length} نتيجة من {data?.data?.length ?? 0} سجل
              </p>
            )}

            <div className="mt-5">
              <Pagination
                skip={skip} limit={limit}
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

// ④ حماية الصفحة كاملة — VIEW_DATABASES
export default withPermission(DatabasesPage, PERMISSIONS.VIEW_DATABASES);