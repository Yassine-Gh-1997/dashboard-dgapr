"use client";

import React, { useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useParams } from "next/navigation";
import dynamic from "next/dynamic";
import {
  Plus,
  Edit,
  Trash2,
  Database,
  Clock,
  Key,
  RefreshCw,
  Timer,
  AlertTriangle,
  X,
  Save,
  Shield,
} from "lucide-react";

import { EditorHandle } from "@/components/SQLEditorUltimate";
import {
  useQueries,
  useCreateQuery,
  useUpdateQuery,
  useDeleteQuery,
} from "@/hooks/useDbQueries";
import { QueryOut } from "@/lib/api/db_queries/types";
import SearchSortControls from "@/components/ui/SearchSortControls";
import Pagination from "@/components/ui/Pagination";
import { FixedBackground, FloatingOrb } from "@/components/ui/floatingOrb";
import { GlassInput, ToggleField } from "@/components/ui/input";
import { Toast } from "@/components/ui/toast";
import { ConfirmDialog } from "@/components/ui/dialog";
import { QueriesTable } from "@/components/ui/table";
import { DatabasePageHeader } from "@/components/ui/headings";
import { DatabaseFormField } from "@/components/ui/form";
import { QueryDrawer } from "@/components/ui/drawers";

// Monaco editor — بدون SSR
/*const SQLEditorUltimate = dynamic(
  () => import("@/components/SQLEditorUltimate"),
  { ssr: false },
);*/

// ─────────────────────────────────────────────────────────────
//  THEME — نفس NewDatabasePage + إضافات بسيطة
// ─────────────────────────────────────────────────────────────
const THEME = {
  // glassmorphism card
  glass: "bg-white/10 backdrop-blur-xl border border-white/20",

  btnPrimary:
    "flex items-center gap-2 px-5 py-2.5 rounded-xl " +
    "bg-green-500 hover:bg-green-600 " +
    "text-white font-semibold shadow-lg transition-all duration-200 active:scale-95 text-sm",
} as const;

const SORT_OPTIONS = [
  { label: "ID", value: "id" },
  { label: "Name", value: "name" },
  { label: "Cache Key", value: "cache_key" },
] as const;
type SortBy = (typeof SORT_OPTIONS)[number]["value"];

export default function DatabaseQueriesPage() {
  const params = useParams<{ id: string }>();
  const dbId = Number(params.id);

  // ── حالة التنقل ──────────────────────────────────────────
  const [skip, setSkip] = useState(0);
  const [limit] = useState(20);
  const [search, setSearch] = useState<string | undefined>(undefined);
  const [sort_by, setSortBy] = useState<SortBy>("id");
  const [sort_order, setSortOrder] = useState<"asc" | "desc">("asc");

  // ── حالة النموذج ─────────────────────────────────────────
  const [modalOpen, setModalOpen] = useState(false);
  const [editingQuery, setEditingQuery] = useState<QueryOut | null>(null);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [cacheKey, setCacheKey] = useState("");
  const [refreshInterval, setRefreshInterval] = useState(900);
  const [cacheTtl, setCacheTtl] = useState(1000);
  const [timeoutSeconds, setTimeoutSeconds] = useState(600);
  const [enableCache, setEnableCache] = useState(true);

  // ── حالة الحذف + Toast ───────────────────────────────────
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);
  const [toast, setToast] = useState<{
    msg: string;
    type: "success" | "error";
  } | null>(null);
  const showToast = (msg: string, type: "success" | "error") =>
    setToast({ msg, type });

  const editorRef = useRef<EditorHandle | null>(null);

  // ── Hooks — نفس الأصل ─────────────────────────────────────
  const { data, isLoading, refetch } = useQueries({
    db_id: dbId,
    skip,
    limit,
    search,
    sort_by,
    sort_order,
  });
  const createMutation = useCreateQuery();
  const updateMutation = useUpdateQuery();
  const deleteMutation = useDeleteQuery();

  // ── فتح النموذج — نفس الأصل ─────────────────────────────
  const openEditor = (query?: QueryOut) => {
    setEditingQuery(query || null);
    setName(query?.name || "");
    setCacheKey(query?.cache_key || "");
    setRefreshInterval(query?.refresh_interval || 900);
    setCacheTtl(query?.cache_ttl || 1000);
    setEnableCache(query?.enable_cache ?? true);
    setTimeoutSeconds(query?.timeout_seconds || 600);
    setModalOpen(true);
    setTimeout(() => editorRef.current?.addSQL(query?.sql || ""), 150);
  };

  // ── حفظ — نفس الأصل ─────────────────────────────────────
  const saveQuery = async () => {
    const sql = editorRef.current?.getValue() || "";
    if (!sql.trim() || !name.trim() || !cacheKey.trim()) {
      showToast("الاسم و Cache Key و SQL مطلوبة!", "error");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name,
        cache_key: cacheKey,
        sql,
        refresh_interval: refreshInterval,
        cache_ttl: cacheTtl,
        enable_cache: enableCache,
        db_id: dbId,
        timeout_seconds: timeoutSeconds,
      };
      if (editingQuery) {
        await updateMutation.mutateAsync({ id: editingQuery.id, payload });
        showToast("تم تحديث الاستعلام بنجاح", "success");
      } else {
        await createMutation.mutateAsync(payload);
        showToast("تم إنشاء الاستعلام بنجاح", "success");
      }
      refetch();
      setModalOpen(false);
      resetForm();
    } catch (err: any) {
      showToast(
        err.response?.data?.message || err.message || "حدث خطأ",
        "error",
      );
    } finally {
      setSaving(false);
    }
  };

  // ── حذف — نفس الأصل ─────────────────────────────────────
  const handleDeleteConfirm = async () => {
    if (pendingDeleteId === null) return;
    await deleteMutation.mutateAsync(pendingDeleteId);
    setPendingDeleteId(null);
    refetch();
    showToast("تم حذف الاستعلام", "success");
  };

  // ── إعادة تعيين النموذج — نفس الأصل ────────────────────
  const resetForm = () => {
    setEditingQuery(null);
    setName("");
    setCacheKey("");
    setRefreshInterval(900);
    setCacheTtl(1000);
    setEnableCache(true);
    setTimeoutSeconds(600);
    editorRef.current?.addSQL("");
  };

  // ─────────────────────────────────────────────────────────
  //  الواجهة
  // ─────────────────────────────────────────────────────────
  return (
    <>
      {/* ① الخلفية */}
      <FixedBackground />

      {/* ⑨ Toast */}
      <AnimatePresence>
        {toast && (
          <Toast
            msg={toast.msg}
            type={toast.type}
            onDone={() => setToast(null)}
          />
        )}
      </AnimatePresence>

      {/* ⑧ تأكيد الحذف */}
      <AnimatePresence>
        {pendingDeleteId !== null && (
          <ConfirmDialog
            onConfirm={handleDeleteConfirm}
            onCancel={() => setPendingDeleteId(null)}
          />
        )}
      </AnimatePresence>

      {/* ⑦ نافذة الاستعلام */}
      <AnimatePresence>
        {modalOpen && (
          <QueryDrawer
            open={modalOpen}
            isEdit={!!editingQuery}
            dbId={dbId}
            editorRef={editorRef}
            name={name}
            cacheKey={cacheKey}
            refreshInterval={refreshInterval}
            cacheTtl={cacheTtl}
            timeoutSeconds={timeoutSeconds}
            enableCache={enableCache}
            sql={editingQuery?.sql || ""} // 💡 مرر هذا السطر هنا لتفادي خطأ "Cannot find"
            onName={setName}
            onCacheKey={setCacheKey}
            onRefreshInterval={setRefreshInterval}
            onCacheTtl={setCacheTtl}
            onTimeoutSeconds={setTimeoutSeconds}
            onEnableCache={setEnableCache}
            onSave={saveQuery}
            onClose={() => {
              setModalOpen(false);
              resetForm();
            }}
            saving={saving}
          />
        )}
      </AnimatePresence>

      {/* المحتوى الرئيسي */}
      <div
        dir="rtl"
        className="relative z-10 min-h-screen flex flex-col
                                w-full px-4 sm:px-6 lg:px-10 py-10 space-y-6"
      >
        {/* ④ عنوان الصفحة */}
        <DatabasePageHeader dbId={dbId} />

        {/* شريط الأزرار + البحث */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
        >
          <button onClick={() => openEditor()} className={THEME.btnPrimary}>
            <Plus size={16} /> استعلام جديد
          </button>
          <SearchSortControls
            initialSearch=""
            sortOptions={
              SORT_OPTIONS as unknown as { label: string; value: SortBy }[]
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

        {/* البطاقة الرئيسية */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className={`${THEME.glass} rounded-2xl shadow-2xl overflow-hidden`}
        >
          {/* رأس البطاقة */}
          <div className="px-5 py-3 border-b border-white/10 flex items-center justify-between">
            <p className="text-white/35 text-xs font-medium">
              {data?.pagination?.total_count ?? 0} استعلام
            </p>
          </div>

          {/* المحتوى: تحميل أو جدول */}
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
                {/* ⑥ جدول الاستعلامات */}
                <QueriesTable
                  queries={data?.data || []}
                  onEdit={openEditor}
                  onDelete={setPendingDeleteId}
                />
                {/* Pagination */}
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
