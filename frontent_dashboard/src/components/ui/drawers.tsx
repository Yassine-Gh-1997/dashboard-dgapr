"use client";

import { motion } from "framer-motion";
import { Database, Save, X } from "lucide-react";
import { DatabaseFormField } from "./form";
import { GlassInput, ToggleField } from "./input";
import React from "react";
import { EditorHandle } from "../SQLEditorUltimate";

// 🚨 =========================================================================
// 💡 الحل الذكي لتسريع الصفحة (DYNAMIC IMPORT WITH NO SSR)
// =========================================================================
// قمنا بنقل استدعاء الـ SQLEditorUltimate إلى هنا بدلاً من الصفحة الرئيسية،
// واستخدمنا dynamic() لمنع المتصفح من تحميل مكتبة Monaco الضخمة فور فتح الصفحة.
// الآن، لن يتم تحميل ملفات المحرر إلا عند فتح الـ Drawer بالفعل!
// =========================================================================
import dynamic from "next/dynamic";

const SQLEditorUltimate = dynamic(
  () => import("../SQLEditorUltimate"),
  {
    ssr: false,
    // أثناء تحميل ملفات المحرر في الخلفية، نعرض هذا الهيكل المؤقت حتى لا تتجمد الواجهة
    loading: () => (
      <div className="h-[300px] w-full flex flex-col items-center justify-center bg-black/30 rounded-xl border border-white/5 gap-2">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
          className="w-5 h-5 rounded-full border-2 border-green-500/40 border-t-green-400"
        />
        <span className="text-white/40 text-xs animate-pulse font-medium">
          جارٍ تهيئة محرر الـ SQL...
        </span>
      </div>
    ),
  }
);

const THEME = {
  label:
    "block text-white/50 text-[11px] font-bold tracking-wider uppercase mb-1.5",
  btnPrimary:
    "flex items-center gap-2 px-5 py-2.5 rounded-xl " +
    "bg-green-500 hover:bg-green-600 " +
    "text-white font-semibold shadow-lg transition-all duration-200 active:scale-95 text-sm",
  btnSecondary:
    "flex items-center gap-2 px-4 py-2 rounded-xl border " +
    "border-white/15 bg-white/6 text-white/60 " +
    "hover:bg-white/12 hover:text-white hover:border-white/30 " +
    "transition-all duration-150 active:scale-95 text-sm",
  glassDeep: "bg-black/50 backdrop-blur-2xl border border-white/12",
} as const;

function QueryDrawer({
  open,
  isEdit,
  dbId,
  editorRef,
  name,
  cacheKey,
  refreshInterval,
  cacheTtl,
  timeoutSeconds,
  enableCache,
  sql, 
  onName,
  onCacheKey,
  onRefreshInterval,
  onCacheTtl,
  onTimeoutSeconds,
  onEnableCache,
  onSave,
  onClose,
  saving,
}: {
  open: boolean;
  isEdit: boolean;
  dbId: number;
  editorRef: React.MutableRefObject<EditorHandle | null>;
  name: string;
  cacheKey: string;
  refreshInterval: number;
  cacheTtl: number;
  timeoutSeconds: number;
  enableCache: boolean;
  sql: string; 
  onName: (v: string) => void;
  onCacheKey: (v: string) => void;
  onRefreshInterval: (v: number) => void;
  onCacheTtl: (v: number) => void;
  onTimeoutSeconds: (v: number) => void;
  onEnableCache: (v: boolean) => void;
  onSave: () => void;
  onClose: () => void;
  saving: boolean;
}) {
  if (!open) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-start justify-center
                 bg-black/65 backdrop-blur-sm overflow-y-auto py-6 px-4"
    >
      <motion.div
        initial={{ scale: 0.96, opacity: 0, y: 16 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.96, opacity: 0, y: 16 }}
        transition={{ type: "spring", stiffness: 280, damping: 28 }}
        className={`${THEME.glassDeep} w-full max-w-3xl rounded-2xl shadow-2xl overflow-hidden`}
      >
        {/* رأس النافذة */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center
                            bg-green-500/20 border border-green-400/25"
            >
              <Database size={15} className="text-green-300" />
            </div>
            <h2 className="text-white font-bold text-base">
              {isEdit ? "تعديل الاستعلام" : "استعلام جديد"}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-xl
                       bg-white/5 hover:bg-red-500/15 text-white/30 hover:text-red-300
                       border border-transparent hover:border-red-500/20 transition-all"
          >
            <X size={14} />
          </button>
        </div>

        {/* جسم النافذة */}
        <div className="p-6 space-y-4">
          {/* صف 1: الاسم + Cache Key */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <DatabaseFormField label="اسم الاستعلام">
              <GlassInput
                value={name}
                onChange={(e) => onName(e.target.value)}
                placeholder="my_query"
              />
            </DatabaseFormField>
            <DatabaseFormField label="Cache Key">
              <GlassInput
                value={cacheKey}
                onChange={(e) => onCacheKey(e.target.value)}
                placeholder="cache_key_name"
              />
            </DatabaseFormField>
          </div>

          {/* صف 2: الأرقام الثلاثة */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <DatabaseFormField label="Refresh Interval (s)">
              <GlassInput
                type="number"
                value={refreshInterval}
                onChange={(e) => onRefreshInterval(Number(e.target.value))}
              />
            </DatabaseFormField>
            <DatabaseFormField label="Cache TTL (s)">
              <GlassInput
                type="number"
                value={cacheTtl}
                onChange={(e) => onCacheTtl(Number(e.target.value))}
              />
            </DatabaseFormField>
            <DatabaseFormField label="Timeout (s)">
              <GlassInput
                type="number"
                value={timeoutSeconds}
                onChange={(e) => onTimeoutSeconds(Number(e.target.value))}
              />
            </DatabaseFormField>
          </div>

          {/* toggle */}
          <ToggleField
            label="تفعيل الكاش (Enable Cache)"
            checked={enableCache}
            onChange={onEnableCache}
          />

          {/* محرر SQL */}
          <div>
            <span className={THEME.label}>استعلام SQL</span>
            <div className="rounded-xl overflow-hidden border border-white/10 mt-1.5">
              {/* استدعاء المكون الديناميكي المحمي من الـ SSR والـ Block-rendering */}
              <SQLEditorUltimate
                ref={editorRef}
                databaseId={dbId}
                editorHeight={300}
                query={sql}
              />
            </div>
          </div>
        </div>

        {/* تذييل النافذة */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-white/10">
          <button
            type="button"
            onClick={onClose}
            className={THEME.btnSecondary}
          >
            <X size={14} /> إلغاء
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className={`${THEME.btnPrimary} ${saving ? "opacity-60 cursor-not-allowed" : ""}`}
          >
            {saving ? (
              <motion.span
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 0.8, ease: "linear" }}
                className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full"
              />
            ) : (
              <Save size={14} />
            )}
            {isEdit ? "حفظ التعديلات" : "إنشاء الاستعلام"}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

export { QueryDrawer };