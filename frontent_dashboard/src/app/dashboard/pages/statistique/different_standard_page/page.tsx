"use client";

import { useState, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { FloatingOrb, Shell } from "@/components/ui/floatingOrb";
import { useSdsData } from "@/hooks/pivot/different_standard_hook";
import { PivotConfig, PivotControls } from "@/components/pivot/PivotControls";
import {
  buildMatrix,
  downloadPivotAsExcel,
  PivotTable,
} from "@/components/pivot/PivotTable";
import { NavDropdown } from "@/components/pivot/NavDropdown";
import { SingleDatePicker } from "@/components/pivot/SingleDatePicker";
import { FilterPanel } from "@/components/pivot/FilterPanel";
import { Spinner } from "@/components/ui/loading";
import { ErrorView } from "@/components/ui/dialog";
import { SearchBar } from "@/components/ui/search";
import { PermissionGate } from "@/components/auth/PermissionGate";
import { PERMISSIONS } from "@/lib/permissions";
import { withPermission } from "@/components/auth/withPermission";

// ── Main page ─────────────────────────────────────────────────────────────────
 function SdsPivotPage() {
  const router = useRouter();

  // Single date — defaults to today
  const [date, setDate] = useState<Date | null>(new Date());
  const [fetchTrigger, setFetchTrigger] = useState(0);
  const [search, setSearch] = useState("");
  const [activeFilters, setActiveFilters] = useState<
    Record<string, Set<string>>
  >({});

  const { data, columns, loading, error, refetch } = useSdsData(
    date,
    fetchTrigger,
  );

  // ── Auto-populate pivot config on first data load ──
  const initialised = useRef(false);
  const [pivotConfig, setPivotConfig] = useState<PivotConfig>({
    rowFields: [],
    colFields: [],
    valueField: "",
    aggFn: "sum",
  });

  // Once columns arrive, set sensible defaults (same heuristic as original page)
  if (!initialised.current && columns.length >= 2) {
    initialised.current = true;
    setPivotConfig({
      rowFields: [columns[0]], // first col as primary row
      colFields:
        columns.length >= 4
          ? [columns[3]] // 4th col as column pivot
          : [columns[columns.length - 2]], // fallback: second-to-last
      valueField: columns[columns.length - 1], // last col (assumed numeric)
      aggFn: "sum",
    });
  }

  // Reset auto-init when user fetches new data (new date)
  const prevTrigger = useRef(fetchTrigger);
  if (prevTrigger.current !== fetchTrigger) {
    prevTrigger.current = fetchTrigger;
    initialised.current = false;
  }

  // ── Apply search + filters ──
  const filteredData = useMemo(() => {
    return data.filter((row) => {
      // Text search across all columns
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
      // Column-level exclusion filters
      for (const [col, excluded] of Object.entries(activeFilters)) {
        if (excluded.size && excluded.has(String(row[col] ?? ""))) return false;
      }
      return true;
    });
  }, [data, columns, search, activeFilters]);

  // ── Matrix for export ──
  const pivotMatrix = useMemo(
    () => buildMatrix(filteredData, pivotConfig),
    [filteredData, pivotConfig],
  );

  // Show full-screen spinner while loading
  if (loading) return <Spinner />;
  // Show error view on fetch failure
  if (error) return <ErrorView error={error} onRetry={refetch} />;

  return (
    <Shell>
      <div className="relative z-10 flex min-h-screen flex-col gap-5 px-4 py-7 md:px-8">
        {/* ── TOP BAR ── */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Back button */}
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

        {/* ── PAGE TITLE ── */}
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
            بمختلف المعايير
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
            {filteredData.length > 0 && (
              <>
                {filteredData.length.toLocaleString("ar-DZ")} سجل
                {filteredData.length !== data.length && (
                  <span className="text-green-400/60">
                    {" "}
                    · مصفى من {data.length.toLocaleString("ar-DZ")}
                  </span>
                )}
              </>
            )}
          </motion.p>
        </div>

        {/* ── SINGLE DATE PICKER ── */}
        <SingleDatePicker
          date={date}
          onDateChange={setDate}
          onFetch={() => setFetchTrigger((n) => n + 1)}
          loading={loading}
        />

        {/* ── SEARCH + FILTER (visible once data has loaded) ── */}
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

        {/* ── PIVOT CONTROLS (visible once data has loaded) ── */}
        {data.length > 0 && (
          <PivotControls
            columns={columns}
            config={pivotConfig}
            onChange={setPivotConfig}
          />
        )}

        {/* ── PIVOT TABLE or empty state ── */}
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
              اختر تاريخاً ثم اضغط{" "}
              <span className="text-green-400/60">جلب البيانات</span>
            </p>
          </motion.div>
        )}

        <div className="h-4" />
      </div>
    </Shell>
  );
}
export default withPermission(SdsPivotPage, PERMISSIONS.VIEW_PIVOT_TABLE);

