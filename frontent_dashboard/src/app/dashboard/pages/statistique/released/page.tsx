"use client";

// ─────────────────────────────────────────────────────────────
//  PivotPage.tsx — مع نظام الصلاحيات
//
//  ما الذي تغيّر؟
//  ① withPermission — يحمي الصفحة كلها
//     إذا المستخدم بدون "view_pivot_table" → يرى صفحة 403
//     لا يصل للكود أو البيانات أصلاً
//
//  ② PermissionGate على زر "تصدير Excel"
//     يظهر فقط لمن لديه "export_data"
//     بدون صلاحية → يختفي الزر تماماً
//
//  ③ usePermission (اختياري) — لو أردت منطقاً شرطياً في الكود
//     مثل تعطيل ميزة معينة بناءً على الصلاحية
//
//  الكود الأصلي: بدون أي تغيير آخر
// ─────────────────────────────────────────────────────────────

import { useState, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";

import { FloatingOrb, Shell } from "@/components/ui/floatingOrb";
import { PivotConfig, PivotControls } from "@/components/pivot/PivotControls";
import {
  buildMatrix,
  downloadPivotAsExcel,
  PivotTable,
} from "@/components/pivot/PivotTable";
import { NavDropdown } from "@/components/pivot/NavDropdown";
import { DateRangePicker } from "@/components/pivot/DateRangePicker";
import { FilterPanel } from "@/components/pivot/FilterPanel";
import { RowData, usePivotData } from "@/hooks/pivot/released";

// ① استيراد أدوات الصلاحيات
import { PermissionGate } from "@/components/auth/PermissionGate";
import { withPermission } from "@/components/auth/withPermission";
import { PERMISSIONS } from "@/lib/permissions";
import { usePermission } from "@/hooks/hasPermission";
import { Spinner } from "@/components/ui/loading";
import { ErrorView } from "@/components/ui/dialog";
import { SearchBar } from "@/components/ui/search";

// ─────────────────────────────────────────────────────────────
//  helpers — بدون تغيير
// ─────────────────────────────────────────────────────────────
function defaultDates() {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - 30);
  return { start, end };
}

// ─────────────────────────────────────────────────────────────
//  PivotPage — المكوّن الرئيسي مع الصلاحيات
// ─────────────────────────────────────────────────────────────
function PivotPage() {
  const router = useRouter();
  const { start, end } = defaultDates();

  const [startDate, setStartDate] = useState<Date | null>(start);
  const [endDate, setEndDate] = useState<Date | null>(end);
  const [fetchTrigger, setFetchTrigger] = useState(0);
  const [search, setSearch] = useState("");
  const [activeFilters, setActiveFilters] = useState<
    Record<string, Set<string>>
  >({});

  const { data, columns, loading, error, refetch } = usePivotData(
    startDate,
    endDate,
    fetchTrigger,
  );

  const initialised = useRef(false);
  const [pivotConfig, setPivotConfig] = useState<PivotConfig>({
    rowFields: [],
    colFields: [],
    valueField: "",
    aggFn: "sum",
  });

  if (!initialised.current && columns.length >= 4) {
    initialised.current = true;
    setPivotConfig({
      rowFields: [columns[1]],
      colFields: [columns[3]],
      valueField: columns[columns.length - 1],
      aggFn: "sum",
    });
  }

  const filteredData = useMemo<RowData[]>(() => {
    return data.filter((row) => {
      if (search) {
        const q = search.toLowerCase();
        if (
          !columns.some((col) =>
            String(row[col] ?? "")
              .toLowerCase()
              .includes(q),
          )
        )
          return false;
      }
      for (const [col, excluded] of Object.entries(activeFilters)) {
        if (excluded.size && excluded.has(String(row[col] ?? ""))) return false;
      }
      return true;
    });
  }, [data, columns, search, activeFilters]);

  const pivotMatrix = useMemo(
    () => buildMatrix(filteredData, pivotConfig),
    [filteredData, pivotConfig],
  );

  if (loading) return <Spinner />;
  if (error) return <ErrorView error={error} onRetry={refetch} />;

  return (
    <Shell>
      <div className="relative z-10 flex min-h-screen flex-col gap-5 px-4 py-7 md:px-8">
        {/* ── TOP BAR ── */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* زر العودة — بدون تغيير */}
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

          {/* Nav + Export */}
          <div className="flex items-center gap-3">
            <NavDropdown />

            {/*
              ② PermissionGate على زر التصدير
              يظهر فقط لمن لديه EXPORT_DATA
              بدون صلاحية → الزر يختفي كلياً من الـ DOM
              لا يُعرض حتى بحالة disabled
            */}
            <PermissionGate permission={PERMISSIONS.EXPORT_DATA}>
              <motion.button
                onClick={() =>
                  pivotMatrix && downloadPivotAsExcel(pivotMatrix, pivotConfig)
                }
                disabled={!pivotMatrix}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="flex items-center gap-2 rounded-xl border border-green-600/30
                           bg-green-700/15 px-4 py-2.5 text-sm font-semibold text-green-300
                           backdrop-blur-sm transition-all hover:border-green-500/50
                           hover:bg-green-700/30 disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M2.859 2.877l12.57-1.795a.5.5 0 01.571.495v21.846a.5.5 0 01-.57.495L2.858 22.123a1 1 0 01-.859-.99V3.867a1 1 0 01.86-.99zM17 3h4a1 1 0 011 1v16a1 1 0 01-1 1h-4V3zm-6.8 9L12 8h-2l-1 2.5L8 8H6l1.8 4L6 16h2l1-2.5 1 2.5h2l-1.8-4z" />
                </svg>
                تصدير Excel
              </motion.button>
            </PermissionGate>
          </div>
        </div>

        {/* ── TITLE ── بدون تغيير */}
        <div className="flex flex-col items-center gap-2 text-center">
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.5 }}
            className="h-px w-40 bg-gradient-to-r from-transparent via-green-400 to-transparent"
          />
          <motion.h1
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-b from-white to-white/60 bg-clip-text text-3xl
                       font-extrabold tracking-tight text-transparent md:text-4xl"
          >
            المفرج عنهم
          </motion.h1>
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.5 }}
            className="h-px w-40 bg-gradient-to-r from-transparent via-green-400 to-transparent"
          />
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="mt-1 text-sm text-white/40"
          >
            {filteredData.length.toLocaleString("ar-DZ")} سجل
            {filteredData.length !== data.length && (
              <span className="text-green-400/60">
                {" "}
                · مصفى من {data.length.toLocaleString("ar-DZ")}
              </span>
            )}
          </motion.p>
        </div>

        {/* ── DATE PICKER ── بدون تغيير */}
        <DateRangePicker
          startDate={startDate}
          endDate={endDate}
          onStartChange={setStartDate}
          onEndChange={setEndDate}
          onFetch={() => setFetchTrigger((n) => n + 1)}
          loading={loading}
        />

        {/* ── SEARCH + FILTER ── بدون تغيير */}
        {data.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-wrap items-center gap-3"
          >
            <SearchBar value={search} onChange={setSearch} />
            <FilterPanel
              columns={columns}
              data={data}
              activeFilters={activeFilters}
              onFilterChange={(col, vals) =>
                setActiveFilters((prev) => ({ ...prev, [col]: vals }))
              }
              onReset={() => setActiveFilters({})}
            />
          </motion.div>
        )}

        {/* ── PIVOT CONFIG ── بدون تغيير */}
        {data.length > 0 && (
          <PivotControls
            columns={columns}
            config={pivotConfig}
            onChange={setPivotConfig}
          />
        )}

        {/* ── PIVOT TABLE ── بدون تغيير */}
        {data.length > 0 ? (
          <PivotTable data={filteredData} config={pivotConfig} />
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-1 flex-col items-center justify-center gap-3 py-24 text-center"
          >
            <div className="text-5xl">📅</div>
            <p className="text-white/30 text-sm">
              اختر نطاقاً زمنياً ثم اضغط{" "}
              <span className="text-green-400/60">جلب البيانات</span>
            </p>
          </motion.div>
        )}

        <div className="h-4" />
      </div>
    </Shell>
  );
}

export default withPermission(PivotPage, PERMISSIONS.VIEW_RELEASED_TABLE);
