

"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { RowData } from "@/hooks/pivot/new_entry_hook";

interface FilterPanelProps {
  columns: string[];
  data: RowData[];
  activeFilters: Record<string, Set<string>>;
  onFilterChange: (col: string, values: Set<string>) => void;
  onReset: () => void;
}

/** Accordion for a single column's filter values */
function ColumnFilter({
  col,
  allValues,
  selected,
  onChange,
}: {
  col: string;
  allValues: string[];
  selected: Set<string>;
  onChange: (vals: Set<string>) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const isFiltered = selected.size > 0 && selected.size < allValues.length;

  function toggle(val: string) {
    const next = new Set(selected);
    if (next.has(val)) {
      next.delete(val);
    } else {
      next.add(val);
    }
    // Empty set = "all selected" (no filter)
    onChange(next.size === allValues.length ? new Set() : next);
  }

  function selectAll() { onChange(new Set()); }
  function selectNone() { onChange(new Set(allValues)); }

  return (
    <div className="border-b border-green-700/20 last:border-0">
      {/* Header row */}
      <button
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center justify-between px-3 py-2.5 text-right
                   text-sm text-white/70 transition-colors hover:text-white/90"
      >
        <span className="flex items-center gap-2 truncate font-medium">
          {isFiltered && (
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-green-400" />
          )}
          {col}
        </span>
        <motion.svg
          animate={{ rotate: expanded ? 180 : 0 }}
          transition={{ duration: 0.2 }}
          className="h-3.5 w-3.5 shrink-0 text-green-400/40"
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </motion.svg>
      </button>

      {/* Value checkboxes */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            {/* Select all / none */}
            <div className="flex gap-3 px-3 pb-1.5 text-xs text-green-400/50">
              <button onClick={selectAll} className="hover:text-green-300 transition-colors">الكل</button>
              <span>·</span>
              <button onClick={selectNone} className="hover:text-green-300 transition-colors">لا شيء</button>
            </div>

            {/* Up to 15 values scrollable */}
            <div
              className="max-h-40 overflow-y-auto px-3 pb-2"
              style={{ scrollbarWidth: "thin", scrollbarColor: "#166534 transparent" }}
            >
              {allValues.map((val) => {
                const checked = selected.size === 0 || selected.has(val);
                return (
                  <label
                    key={val}
                    className="flex cursor-pointer items-center gap-2 py-1 text-xs text-white/60
                               transition-colors hover:text-white/85"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggle(val)}
                      className="accent-green-500 h-3.5 w-3.5 shrink-0"
                    />
                    <span className="truncate" title={val}>{val}</span>
                  </label>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function FilterPanel({
  columns,
  data,
  activeFilters,
  onFilterChange,
  onReset,
}: FilterPanelProps) {
  const [panelOpen, setPanelOpen] = useState(false);

  // Unique values per column, memoised so they don't recompute on every render
  const uniqueValues = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const col of columns) {
      const vals = Array.from(new Set(data.map((r) => String(r[col] ?? ""))));
      map[col] = vals.sort();
    }
    return map;
  }, [columns, data]);

  const activeCount = Object.values(activeFilters).filter((s) => s.size > 0).length;

  return (
    <div className="relative">
      {/* Toggle button */}
      <motion.button
        onClick={() => setPanelOpen((v) => !v)}
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        className="flex shrink-0 items-center gap-2 rounded-xl border border-green-600/30
                   bg-green-700/15 px-4 py-2.5 text-sm font-semibold text-green-300
                   backdrop-blur-sm transition-all duration-200 hover:border-green-500/50
                   hover:bg-green-700/30"
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
          <path d="M3 4.5h18v2H3v-2zm3 7h12v2H6v-2zm3 7h6v2H9v-2z" />
        </svg>
        تصفية
        {activeCount > 0 && (
          <span className="rounded-full bg-green-500 px-1.5 py-0.5 text-xs font-bold text-black leading-none">
            {activeCount}
          </span>
        )}
      </motion.button>

      {/* Slide-out panel */}
      <AnimatePresence>
        {panelOpen && (
          <motion.div
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 16 }}
            transition={{ duration: 0.25 }}
            className="absolute left-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-2xl
                       border border-green-700/30 bg-[#071a0f]/95 shadow-2xl backdrop-blur-xl"
          >
            {/* Panel header */}
            <div className="flex items-center justify-between border-b border-green-700/20 px-4 py-3">
              <span className="text-sm font-bold text-white/80">تصفية الأعمدة</span>
              {activeCount > 0 && (
                <button
                  onClick={onReset}
                  className="text-xs text-red-400/70 hover:text-red-300 transition-colors"
                >
                  إعادة تعيين
                </button>
              )}
            </div>

            {/* One accordion per column */}
            <div
              className="max-h-96 overflow-y-auto"
              style={{ scrollbarWidth: "thin", scrollbarColor: "#166534 transparent" }}
            >
              {columns.map((col) => (
                <ColumnFilter
                  key={col}
                  col={col}
                  allValues={uniqueValues[col] ?? []}
                  selected={activeFilters[col] ?? new Set()}
                  onChange={(vals) => onFilterChange(col, vals)}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}