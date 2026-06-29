"use client";

// ─────────────────────────────────────────────────────────────
//  app/dashboard/dg/list/[cardKey]/page.tsx
//
//  صفحة القائمة الديناميكية للـ DG Dashboard
//  نفس تصميم ListPage الأصلي تماماً
//
//  تدفق البيانات:
//  ① المستخدم يضغط بطاقة في DGDashboardContainer
//  ② يُحوَّل إلى /dashboard/dg/list/[cardKey]
//  ③ cardKey → getRouteByKey(cardKey) → route.apiRoute
//  ④ getReport(route.key) أو fetch(route.apiRoute) → بيانات الجدول
//
//  المكوّنات المُعاد استخدامها من ListPage:
//  • BackButton    — زر العودة المتحرك
//  • PageTitle     — عنوان + عدد السجلات
//  • Controls      — بحث + تصدير Excel
//  • DataTable     — الجدول مع sticky header
//  • FullScreenWrapper — شاشات التحميل/الخطأ
// ─────────────────────────────────────────────────────────────

import { use, useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import * as XLSX from "xlsx";

import { getRouteByKey } from "@/app/config/cardRoutes";
import { getReport } from "@/lib/api/report";
import { FloatingOrb } from "@/components/ui/floatingOrb";

// ─────────────────────────────────────────────────────────────
//  النوع — كل صف في الجدول
// ─────────────────────────────────────────────────────────────
type RowData = Record<string, any>;

// ─────────────────────────────────────────────────────────────
//  ألوان بادج الوضعية — نفس ListPage الأصلي
// ─────────────────────────────────────────────────────────────
const STATUS_STYLES: Record<string, string> = {
  "حكم نهائي":     "bg-red-500/20 text-red-300 border border-red-500/20",
  "حكم غير نهائي": "bg-amber-500/20 text-amber-300 border border-amber-500/20",
  "متهم":          "bg-blue-500/20 text-blue-300 border border-blue-500/20",
};

// ─────────────────────────────────────────────────────────────
//  hook: useDGListData
//  يجلب البيانات من getReport(key) ويستخرج الأعمدة تلقائياً
//  من أول صف في المصفوفة
// ─────────────────────────────────────────────────────────────
function useDGListData(routeKey: string | null) {
  const [data, setData]       = useState<RowData[]>([]);
  const [columns, setColumns] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!routeKey) return;
    setLoading(true);
    setError(null);
    try {
      // getReport يُرجع مصفوفة من الصفوف
      const rows: RowData[] = await getReport(routeKey);

      // استخراج أسماء الأعمدة من أول صف
      const cols = rows.length > 0 ? Object.keys(rows[0]) : [];

      setData(rows);
      setColumns(cols);
    } catch (err: any) {
      setError(err?.message ?? "خطأ غير معروف");
    } finally {
      setLoading(false);
    }
  }, [routeKey]);

  useEffect(() => { fetchData(); }, [fetchData]);

  return { data, columns, loading, error, refetch: fetchData };
}

// ─────────────────────────────────────────────────────────────
//  ① BackButton — نفس ListPage الأصلي
// ─────────────────────────────────────────────────────────────
function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <motion.button
      onClick={onClick}
      initial={{ opacity: 0, x: 16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      whileHover="hover"
      className="group flex items-center gap-2 self-start"
    >
      <div className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-green-600/30 bg-white/5 backdrop-blur-sm transition-all duration-300 group-hover:border-green-400/60 group-hover:bg-green-900/40">
        <motion.svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 20 20"
          fill="currentColor"
          className="h-4 w-4 text-green-400"
          variants={{
            hover: {
              x: [0, -14, 14, 0],
              opacity: [1, 0, 0, 1],
              transition: { duration: 0.45, ease: "easeInOut" },
            },
          }}
        >
          <path
            fillRule="evenodd"
            d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z"
            clipRule="evenodd"
          />
        </motion.svg>
        <motion.span
          className="absolute inset-0 rounded-full border border-green-400/40"
          variants={{
            hover: {
              scale: [1, 1.5],
              opacity: [0.6, 0],
              transition: { duration: 0.5, ease: "easeOut" },
            },
          }}
        />
      </div>
      <span className="text-sm font-medium text-green-400/70 transition-colors duration-200 group-hover:text-green-300">
        العودة إلى لوحة التحكم
      </span>
    </motion.button>
  );
}

// ─────────────────────────────────────────────────────────────
//  ② PageTitle — عنوان + عدد السجلات
// ─────────────────────────────────────────────────────────────
function PageTitle({
  label,
  count,
  total,
}: {
  label: string;
  count: number;
  total: number;
}) {
  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="h-px w-40 bg-gradient-to-r from-transparent via-green-400 to-transparent"
      />
      <motion.h1
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.15 }}
        className="bg-gradient-to-b from-white to-white/60 bg-clip-text
                   text-3xl font-extrabold tracking-tight text-transparent md:text-4xl"
      >
        {label}
      </motion.h1>
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="h-px w-40 bg-gradient-to-r from-transparent via-green-400 to-transparent"
      />
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="mt-1 text-sm text-white/40"
      >
        {count} سجل
        {count !== total && (
          <span className="text-green-400/60"> · مصفى من {total}</span>
        )}
      </motion.p>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  ③ Controls — بحث + تصدير Excel
// ─────────────────────────────────────────────────────────────
function Controls({
  search,
  onSearch,
  onExport,
}: {
  search: string;
  onSearch: (v: string) => void;
  onExport: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.2 }}
      className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
    >
      {/* حقل البحث */}
      <div className="relative w-full sm:max-w-sm">
        <svg
          className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-green-400/40"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path
            fillRule="evenodd"
            d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z"
            clipRule="evenodd"
          />
        </svg>
        <input
          type="text"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder="بحث في القائمة..."
          className="w-full rounded-xl border border-green-700/30 bg-white/5 py-2.5 pr-9 pl-4
                     text-sm text-white placeholder-white/25 outline-none backdrop-blur-sm
                     transition-all duration-200 focus:border-green-500/50 focus:bg-white/8
                     focus:ring-1 focus:ring-green-500/20"
        />
      </div>

      {/* زر التصدير */}
      <motion.button
        onClick={onExport}
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        className="flex shrink-0 items-center gap-2 rounded-xl border border-green-600/30
                   bg-green-700/15 px-5 py-2.5 text-sm font-semibold text-green-300
                   backdrop-blur-sm transition-all duration-200
                   hover:border-green-500/50 hover:bg-green-700/30"
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
          <path d="M2.859 2.877l12.57-1.795a.5.5 0 01.571.495v21.846a.5.5 0 01-.57.495L2.858 22.123a1 1 0 01-.859-.99V3.867a1 1 0 01.86-.99zM17 3h4a1 1 0 011 1v16a1 1 0 01-1 1h-4V3zm-6.8 9L12 8h-2l-1 2.5L8 8H6l1.8 4L6 16h2l1-2.5 1 2.5h2l-1.8-4z" />
        </svg>
        تصدير Excel
      </motion.button>
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────
//  ④ StatusBadge — بادج الوضعية الملوّن
// ─────────────────────────────────────────────────────────────
function StatusBadge({ value }: { value: string }) {
  const style =
    STATUS_STYLES[value] ?? "bg-white/10 text-white/60 border border-white/10";
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${style}`}
    >
      {value}
    </span>
  );
}

// ─────────────────────────────────────────────────────────────
//  ⑤ DataTable — الجدول مع sticky header وتمرير داخلي
//  نفس DataTable في ListPage الأصلي بدون تغيير
// ─────────────────────────────────────────────────────────────
function DataTable({ columns, rows }: { columns: string[]; rows: RowData[] }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.25 }}
      className="relative min-w-0 overflow-hidden rounded-2xl border border-green-700/30
                 bg-white/5 shadow-xl backdrop-blur-xl"
    >
      {/* خط بريق علوي */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-px bg-gradient-to-r from-transparent via-green-400/50 to-transparent" />

      {/* حاوية التمرير */}
      <div
        className="overflow-x-auto overflow-y-auto"
        style={{
          maxHeight: "calc(100vh - 22rem)",
          scrollbarWidth: "thin",
          scrollbarColor: "#166534 transparent",
        }}
      >
        <table className="w-full min-w-max text-sm">
          {/* رأس الجدول ثابت */}
          <thead className="sticky top-0 z-20">
            <tr className="border-b border-green-700/30 bg-[#0a1a10]">
              {/* عمود الرقم */}
              <th
                className="sticky right-0 z-30 bg-[#0a1a10] px-4 py-3
                           text-right text-xs font-bold text-green-400/60"
                style={{ minWidth: "2.5rem" }}
              >
                #
              </th>
              {columns.map((col) => (
                <th
                  key={col}
                  className="px-4 py-3 text-right text-xs font-bold text-green-400/70"
                  style={{ minWidth: "6rem", maxWidth: "12rem" }}
                >
                  <span className="block truncate" title={col}>
                    {col}
                  </span>
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            <AnimatePresence mode="sync">
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length + 1}
                    className="py-20 text-center text-white/25"
                  >
                    لا توجد نتائج مطابقة
                  </td>
                </tr>
              ) : (
                rows.map((row, rowIdx) => (
                  <motion.tr
                    key={rowIdx}
                    initial={{ opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      duration: 0.2,
                      delay: Math.min(rowIdx, 25) * 0.025,
                    }}
                    className="group border-b border-green-700/15 transition-colors
                               duration-150 hover:bg-white/[0.035]"
                  >
                    {/* رقم الصف — ثابت */}
                    <td
                      className="sticky right-0 z-10 bg-[#071210]/60 px-4 py-3
                                 text-xs font-medium tabular-nums text-white/25
                                 backdrop-blur-sm group-hover:bg-[#0d1f14]/80"
                      style={{ minWidth: "2.5rem" }}
                    >
                      {rowIdx + 1}
                    </td>

                    {columns.map((col) => (
                      <td
                        key={col}
                        className="px-4 py-3 text-white/75"
                        style={{ minWidth: "6rem", maxWidth: "12rem" }}
                        title={
                          col !== "الوضعية"
                            ? String(row[col] ?? "")
                            : undefined
                        }
                      >
                        {col === "الوضعية" ? (
                          <StatusBadge value={String(row[col] ?? "")} />
                        ) : (
                          <span className="block truncate leading-relaxed">
                            {row[col] ?? "—"}
                          </span>
                        )}
                      </td>
                    ))}
                  </motion.tr>
                ))
              )}
            </AnimatePresence>
          </tbody>
        </table>
      </div>

      {/* تلاشي الحافة اليسرى */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-black/20 to-transparent" />
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────
//  ⑥ FullScreenWrapper — غلاف شاشات التحميل/الخطأ
// ─────────────────────────────────────────────────────────────
function FullScreenWrapper({ children }: { children: React.ReactNode }) {
  return (
    <div
      dir="rtl"
      className="relative flex min-h-screen items-center justify-center overflow-hidden
                 bg-[radial-gradient(ellipse_at_top,var(--tw-gradient-stops))]
                 from-green-900 via-black to-black"
    >
      <FloatingOrb
        style={{ width: 400, height: 400, background: "#16a34a", top: -80, left: -80 }}
      />
      <FloatingOrb
        style={{ width: 300, height: 300, background: "#15803d", bottom: -60, right: -60 }}
      />
      {children}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  DGListPage — الصفحة الرئيسية
//
//  المسار: /dashboard/dg/list/[cardKey]
//  cardKey يأتي من URL → getRouteByKey(cardKey) → route.key
//  → useDGListData(route.key) → getReport(route.key)
// ─────────────────────────────────────────────────────────────
export default function DGListPage({
  params,
}: {
  params: Promise<{ cardKey: string }>;
}) {
  // ① استخراج cardKey من URL params
  const { cardKey } = use(params);
  const router = useRouter();
  const [search, setSearch] = useState("");

  // ② البحث عن إعدادات البطاقة في CARD_ROUTES
  //    مثال: cardKey = "r_a_c" → { key: "r_a_c", apiRoute: "...", label: "..." }
  const routeConfig = getRouteByKey(cardKey);

  // ③ جلب البيانات — يمرر route.key إلى getReport
  //    إذا لم يوجد routeConfig نمرر null → Hook لا يجلب شيئاً
  const { data, columns, loading, error, refetch } = useDGListData(
    routeConfig?.key ?? null
  );

  // ④ فلترة الصفوف بالبحث عبر كل الأعمدة
  const filtered: RowData[] = data.filter((row) =>
    columns.some((col) =>
      String(row[col] ?? "")
        .toLowerCase()
        .includes(search.toLowerCase())
    )
  );

  // ⑤ تصدير Excel — نفس منطق ListPage الأصلي
  const handleExport = () => {
    const ws = XLSX.utils.json_to_sheet(filtered);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "بيانات");
    // عرض الأعمدة تلقائي حسب أطول قيمة
    ws["!cols"] = columns.map((col) => ({
      wch: Math.max(
        col.length,
        ...filtered.map((r) => String(r[col] ?? "").length)
      ),
    }));
    XLSX.writeFile(
      wb,
      `${routeConfig?.label ?? cardKey}_${new Date().toLocaleDateString("ar-DZ")}.xlsx`
    );
  };

  // ── شاشة التحميل ──────────────────────────────────────────
  if (loading) {
    return (
      <FullScreenWrapper>
        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="z-10 flex flex-col items-center gap-6"
        >
          <div className="relative h-16 w-16">
            <div className="absolute inset-0 rounded-full border-4 border-green-800" />
            <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-green-400" />
          </div>
          <p className="text-xl font-semibold tracking-wide text-white/80">
            جاري تحميل البيانات…
          </p>
        </motion.div>
      </FullScreenWrapper>
    );
  }

  // ── بطاقة غير موجودة في CARD_ROUTES ──────────────────────
  if (!routeConfig) {
    return (
      <FullScreenWrapper>
        <div className="z-10 flex flex-col items-center gap-4 text-center">
          <p className="text-4xl">🔍</p>
          <p className="text-xl font-bold text-white/50">
            هذه البطاقة غير مرتبطة بقائمة
          </p>
          <button
            onClick={() => router.back()}
            className="mt-2 rounded-full bg-green-700/30 px-6 py-2 text-sm
                       text-green-300 transition-colors hover:bg-green-700/50"
          >
            العودة
          </button>
        </div>
      </FullScreenWrapper>
    );
  }

  // ── شاشة الخطأ ────────────────────────────────────────────
  if (error) {
    return (
      <FullScreenWrapper>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="z-10 flex flex-col items-center gap-4 text-center"
        >
          <p className="text-5xl">⚠️</p>
          <p className="text-2xl font-bold text-red-400">خطأ في الاتصال</p>
          <p className="text-sm text-white/40">{error}</p>
          <div className="flex gap-3">
            <button
              onClick={refetch}
              className="rounded-full bg-green-700/30 px-6 py-2 text-sm
                         text-green-300 transition-colors hover:bg-green-700/50"
            >
              إعادة المحاولة
            </button>
            <button
              onClick={() => router.back()}
              className="rounded-full bg-white/5 px-6 py-2 text-sm
                         text-white/50 transition-colors hover:bg-white/10"
            >
              العودة
            </button>
          </div>
        </motion.div>
      </FullScreenWrapper>
    );
  }

  // ── الصفحة الرئيسية ───────────────────────────────────────
  return (
    <div
      dir="rtl"
      className="relative min-h-screen min-w-0 overflow-hidden
                 bg-[radial-gradient(ellipse_at_top,var(--tw-gradient-stops))]
                 from-green-900 via-black to-black"
    >
      {/* الخلفية */}
      <FloatingOrb style={{ width: 500, height: 500, background: "#16a34a", top: -150, right: -150 }} />
      <FloatingOrb style={{ width: 350, height: 350, background: "#15803d", bottom: -100, left: -100 }} />
      <FloatingOrb style={{ width: 180, height: 180, background: "#166534", top: "40%", left: "30%" }} />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px)," +
            "linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />

      {/* المحتوى */}
      <div className="relative z-10 flex min-h-screen min-w-0 flex-col gap-6 px-4 py-8 md:px-8">

        {/* زر العودة */}
        <BackButton onClick={() => router.back()} />

        {/* العنوان */}
        <PageTitle
          label={routeConfig.label}
          count={filtered.length}
          total={data.length}
        />

        {/* البحث + التصدير */}
        <Controls
          search={search}
          onSearch={setSearch}
          onExport={handleExport}
        />

        {/* الجدول */}
        <div className="min-w-0 flex-1">
          <DataTable columns={columns} rows={filtered} />
        </div>

        <div className="h-4" />
      </div>
    </div>
  );
}