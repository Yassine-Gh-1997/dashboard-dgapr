/**
 * PivotTable.tsx
 * ──────────────
 * Handles 4 modes gracefully:
 *
 *  MODE 0 — no rowFields, no colFields
 *    → single cell: grand total of valueField
 *
 *  MODE 1 — rowFields only, no colFields
 *    → one row per unique row-key, one "الإجمالي" column
 *
 *  MODE 2 — colFields only, no rowFields
 *    → one header row with all col-keys, one data row "الإجمالي"
 *
 *  MODE 3 — both rowFields + colFields (full pivot)
 *    → hierarchical merged rows × dynamic columns
 *
 * HOOKS RULE: ALL useMemo calls are at the TOP before any conditional return.
 */
"use client";

import { useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import * as XLSX from "xlsx";
import type { PivotConfig, AggFn } from "./PivotControls";
import { RowData } from "@/hooks/pivot/new_entry_hook";

// ─────────────────────────────────────────────────────────────────────────────
// Pure helpers
// ─────────────────────────────────────────────────────────────────────────────

function aggregate(values: number[], fn: AggFn): number {
  if (!values.length) return 0;
  switch (fn) {
    case "sum":   return values.reduce((a, b) => a + b, 0);
    case "avg":   return values.reduce((a, b) => a + b, 0) / values.length;
    case "count": return values.length;
    case "min":   return Math.min(...values);
    case "max":   return Math.max(...values);
  }
}

function fmt(n: number, fn: AggFn): string {
  if (n === 0) return "0";
  return fn === "avg" ? n.toFixed(1) : n.toLocaleString("ar-DZ");
}

function heatBg(value: number, min: number, max: number): string {
  if (max === min || value === 0) return "";
  const alpha = 0.06 + ((value - min) / (max - min)) * 0.28;
  return `rgba(34,197,94,${alpha.toFixed(2)})`;
}

function numericValues(data: RowData[], field: string): number[] {
  return data.map((r) => parseFloat(String(r[field] ?? 0))).filter((n) => !isNaN(n));
}

// ─────────────────────────────────────────────────────────────────────────────
// Matrix types & builder
// ─────────────────────────────────────────────────────────────────────────────

interface LeafRow {
  rowFieldValues: string[];
  cells:          Record<string, number>;
  rowTotal:       number;
}

export interface PivotMatrix {
  mode:       0 | 1 | 2 | 3;
  leafRows:   LeafRow[];
  colKeys:    string[];
  colTotals:  Record<string, number>;
  grandTotal: number;
}

export function buildMatrix(data: RowData[], config: PivotConfig): PivotMatrix {
  const { rowFields, colFields, valueField, aggFn } = config;

  const hasRows = rowFields.length > 0;
  const hasCols = colFields.length > 0;
  const hasVal  = !!valueField;

  // ── MODE 0: nothing selected ──────────────────────────────────────────────
  if (!hasRows && !hasCols) {
    const grand = hasVal ? aggregate(numericValues(data, valueField), aggFn) : 0;
    return {
      mode: 0,
      leafRows:  [],
      colKeys:   [],
      colTotals: {},
      grandTotal: grand,
    };
  }

  // ── Collect unique column keys (used in MODE 2 & 3) ──────────────────────
  const colKeySet = new Set<string>();
  if (hasCols) {
    for (const r of data)
      colKeySet.add(colFields.map((f) => String(r[f] ?? "")).join(" › "));
  }
  const colKeys = hasCols ? Array.from(colKeySet).sort() : [];

  // ── MODE 2: colFields only, no rowFields ──────────────────────────────────
  if (!hasRows && hasCols) {
    const raw: Record<string, number[]> = {};
    for (const ck of colKeys) raw[ck] = [];
    if (hasVal) {
      for (const r of data) {
        const ck = colFields.map((f) => String(r[f] ?? "")).join(" › ");
        const n  = parseFloat(String(r[valueField] ?? 0));
        if (!isNaN(n)) raw[ck].push(n);
      }
    }
    const cells: Record<string, number> = {};
    for (const ck of colKeys) cells[ck] = aggregate(raw[ck], aggFn);
    const grand = hasVal ? aggregate(numericValues(data, valueField), aggFn) : 0;
    // Represent as a single "total" leaf row
    const singleRow: LeafRow = { rowFieldValues: ["الإجمالي"], cells, rowTotal: grand };
    const colTotals: Record<string, number> = { ...cells }; // same as the only row
    return { mode: 2, leafRows: [singleRow], colKeys, colTotals, grandTotal: grand };
  }

  // ── Collect unique row keys (used in MODE 1 & 3) ──────────────────────────
  const rowKeySet = new Set<string>();
  for (const r of data)
    rowKeySet.add(rowFields.map((f) => String(r[f] ?? "")).join("\0"));

  const rowKeys = Array.from(rowKeySet).sort((a, b) => {
    const ap = a.split("\0"), bp = b.split("\0");
    for (let i = 0; i < ap.length; i++) {
      const c = (ap[i] ?? "").localeCompare(bp[i] ?? "");
      if (c !== 0) return c;
    }
    return 0;
  });

  // ── MODE 1: rowFields only, no colFields ──────────────────────────────────
  if (hasRows && !hasCols) {
    // raw[rowKey] = number[]
    const raw: Record<string, number[]> = {};
    for (const rk of rowKeys) raw[rk] = [];
    if (hasVal) {
      for (const r of data) {
        const rk = rowFields.map((f) => String(r[f] ?? "")).join("\0");
        const n  = parseFloat(String(r[valueField] ?? 0));
        if (!isNaN(n)) raw[rk].push(n);
      }
    }
    const leafRows: LeafRow[] = rowKeys.map((rk) => ({
      rowFieldValues: rk.split("\0"),
      cells:          {},          // no col breakdown
      rowTotal:       aggregate(raw[rk], aggFn),
    }));
    const grand = hasVal ? aggregate(numericValues(data, valueField), aggFn) : 0;
    return { mode: 1, leafRows, colKeys: [], colTotals: {}, grandTotal: grand };
  }

  // ── MODE 3: both rowFields + colFields ────────────────────────────────────
  const raw: Record<string, Record<string, number[]>> = {};
  for (const rk of rowKeys) { raw[rk] = {}; for (const ck of colKeys) raw[rk][ck] = []; }
  if (hasVal) {
    for (const r of data) {
      const rk = rowFields.map((f) => String(r[f] ?? "")).join("\0");
      const ck = colFields.map((f) => String(r[f] ?? "")).join(" › ");
      const n  = parseFloat(String(r[valueField] ?? 0));
      if (!isNaN(n) && raw[rk]?.[ck] !== undefined) raw[rk][ck].push(n);
    }
  }
  const leafRows: LeafRow[] = rowKeys.map((rk) => {
    const cells: Record<string, number> = {};
    for (const ck of colKeys) cells[ck] = aggregate(raw[rk][ck], aggFn);
    const allNums = colKeys.flatMap((ck) => raw[rk][ck]);
    return { rowFieldValues: rk.split("\0"), cells, rowTotal: aggregate(allNums, aggFn) };
  });
  const colTotals: Record<string, number> = {};
  for (const ck of colKeys)
    colTotals[ck] = aggregate(rowKeys.flatMap((rk) => raw[rk][ck]), aggFn);
  const grand = hasVal ? aggregate(numericValues(data, valueField), aggFn) : 0;

  return { mode: 3, leafRows, colKeys, colTotals, grandTotal: grand };
}

// ─────────────────────────────────────────────────────────────────────────────
// Rowspan computation (MODE 3 only)
// ─────────────────────────────────────────────────────────────────────────────

function computeRowspans(leafRows: LeafRow[], fieldCount: number): number[][] {
  const rs: number[][] = leafRows.map(() => new Array(fieldCount).fill(1));
  for (let fi = 0; fi < fieldCount; fi++) {
    let i = 0;
    while (i < leafRows.length) {
      const prefix = leafRows[i].rowFieldValues.slice(0, fi + 1).join("\0");
      let j = i + 1;
      while (j < leafRows.length &&
             leafRows[j].rowFieldValues.slice(0, fi + 1).join("\0") === prefix) j++;
      rs[i][fi] = j - i;
      for (let k = i + 1; k < j; k++) rs[k][fi] = 0;
      i = j;
    }
  }
  return rs;
}

// ─────────────────────────────────────────────────────────────────────────────
// Excel export
// ─────────────────────────────────────────────────────────────────────────────

export function downloadPivotAsExcel(matrix: PivotMatrix, config: PivotConfig) {
  const { leafRows, colKeys, colTotals, grandTotal, mode } = matrix;
  const { rowFields, aggFn } = config;

  let rows: any[][] = [];

  if (mode === 0) {
    rows = [["الإجمالي الكلي"], [grandTotal]];
  } else if (mode === 1) {
    rows = [
      [...rowFields, "الإجمالي"],
      ...leafRows.map((r) => [...r.rowFieldValues, r.rowTotal]),
      [...rowFields.map((_, i) => i === 0 ? "الإجمالي" : ""), grandTotal],
    ];
  } else if (mode === 2) {
    rows = [
      ["", ...colKeys, "الإجمالي"],
      ["الإجمالي", ...colKeys.map((ck) => leafRows[0]?.cells[ck] ?? 0), grandTotal],
    ];
  } else {
    rows = [
      [...rowFields, ...colKeys, "الإجمالي"],
      ...leafRows.map((r) => [...r.rowFieldValues, ...colKeys.map((ck) => r.cells[ck]), r.rowTotal]),
      [...rowFields.map((_, i) => i === 0 ? "الإجمالي" : ""), ...colKeys.map((ck) => colTotals[ck]), grandTotal],
    ];
  }

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws["!cols"] = (rows[0] ?? []).map((h: any) => ({ wch: Math.max(String(h).length + 4, 12) }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "الجدول المحوري");
  XLSX.writeFile(wb, `pivot_${aggFn}_${new Date().toLocaleDateString("ar-DZ")}.xlsx`);
}

// ─────────────────────────────────────────────────────────────────────────────
// Shared table chrome
// ─────────────────────────────────────────────────────────────────────────────

function TableShell({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="relative overflow-hidden rounded-2xl border border-green-700/30
                 bg-white/5 shadow-xl backdrop-blur-xl"
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-px
                      bg-gradient-to-r from-transparent via-green-400/50 to-transparent" />
      <div
        className="overflow-x-auto overflow-y-auto"
        style={{ maxHeight: "calc(100vh - 28rem)", scrollbarWidth: "thin", scrollbarColor: "#166534 transparent" }}
      >
        {children}
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-6
                      bg-gradient-to-r from-black/15 to-transparent" />
    </motion.div>
  );
}

// Shared header cell style
const thCls = "px-3 py-2.5 text-[10px] font-bold";

// ─────────────────────────────────────────────────────────────────────────────
// MODE 0 — Grand total card
// ─────────────────────────────────────────────────────────────────────────────

function GrandTotalCard({ value, fn, hasValue }: { value: number; fn: AggFn; hasValue: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex flex-col items-center justify-center gap-2 rounded-2xl
                 border border-green-700/30 bg-white/5 py-14 shadow-xl backdrop-blur-xl"
    >
      <p className="text-xs font-bold uppercase tracking-widest text-green-500/40">
        الإجمالي الكلي
      </p>
      {hasValue ? (
        <p className="text-5xl font-extrabold tabular-nums text-green-300">
          {fmt(value, fn)}
        </p>
      ) : (
        <p className="text-sm text-white/20">اختر حقل القيمة لحساب المجموع</p>
      )}
      <p className="mt-1 text-[10px] text-white/20">
        اختر حقول الصفوف أو الأعمدة لتفصيل البيانات
      </p>
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────────────────────────

export function PivotTable({ data, config }: { data: RowData[]; config: PivotConfig }) {

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  //  ALL hooks first — no conditional returns yet
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  const matrix = useMemo(() => buildMatrix(data, config), [data, config]);

  const { mode, leafRows, colKeys, colTotals, grandTotal } = matrix;
  const fieldCount = config.rowFields.length;

  const rowspans = useMemo(
    () => (mode === 3 ? computeRowspans(leafRows, fieldCount) : []),
    [mode, leafRows, fieldCount]
  );

  const allCellValues = useMemo(
    () => leafRows.flatMap((r) => colKeys.map((ck) => r.cells[ck] ?? 0)),
    [leafRows, colKeys]
  );
  const minVal = allCellValues.length ? Math.min(...allCellValues) : 0;
  const maxVal = allCellValues.length ? Math.max(...allCellValues) : 0;

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  //  Conditional renders — after all hooks
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  // MODE 0 — grand total card
  if (mode === 0) {
    return (
      <GrandTotalCard
        value={grandTotal}
        fn={config.aggFn}
        hasValue={!!config.valueField}
      />
    );
  }

  // MODE 1 — rows only → single "الإجمالي" column
  if (mode === 1) {
    const rowNums = leafRows.map((r) => r.rowTotal);
    const rMin = rowNums.length ? Math.min(...rowNums) : 0;
    const rMax = rowNums.length ? Math.max(...rowNums) : 0;

    return (
      <TableShell>
        <table className="w-full text-xs" style={{ tableLayout: "auto" }}>
          <colgroup>
            {config.rowFields.map((_, fi) => (
              <col key={fi} style={{ minWidth: fi === 0 ? "9rem" : "7rem" }} />
            ))}
            <col style={{ minWidth: "6rem" }} />
          </colgroup>

          <thead className="sticky top-0 z-20">
            <tr className="border-b border-green-700/30 bg-[#0a1a10]">
              {config.rowFields.map((field, fi) => (
                <th key={fi}
                    className={`${thCls} text-right text-green-400/70
                      ${fi === 0 ? "sticky right-0 z-30 bg-[#0a1a10]" : ""}`}>
                  {field}
                </th>
              ))}
              <th className={`${thCls} text-center text-green-300/80`}>الإجمالي</th>
            </tr>
          </thead>

          <tbody>
            <AnimatePresence mode="sync">
              {leafRows.map((row, rowIdx) => {
                const rs = mode === 1
                  ? computeRowspans(leafRows, fieldCount)[rowIdx] ?? []
                  : [];

                return (
                  <motion.tr key={rowIdx}
                    initial={{ opacity: 0, x: 5 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.15, delay: Math.min(rowIdx, 25) * 0.016 }}
                    className="group border-b border-green-700/10 hover:bg-white/[0.025] transition-colors">
                    {config.rowFields.map((_, fi) => {
                      const span = rs[fi] ?? 1;
                      if (span === 0) return null;
                      const val = row.rowFieldValues[fi] ?? "";
                      return (
                        <td key={fi}
                            rowSpan={span > 1 ? span : undefined}
                            title={val}
                            className={`px-3 py-2 text-right align-top font-medium truncate transition-colors
                              ${fi === 0
                                ? "sticky right-0 z-10 bg-[#071210]/80 text-white/75 text-xs backdrop-blur-sm group-hover:bg-[#0d1f14]/80 border-r border-green-700/20"
                                : "text-white/55 text-[11px] pl-5"}`}>
                          {fi === 0 && span > 1 && (
                            <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-green-500/60 align-middle" />
                          )}
                          {val}
                        </td>
                      );
                    })}
                    <td className="px-3 py-2 text-center tabular-nums font-semibold text-green-300/80"
                        style={{ background: heatBg(row.rowTotal, rMin, rMax) }}>
                      {fmt(row.rowTotal, config.aggFn)}
                    </td>
                  </motion.tr>
                );
              })}
            </AnimatePresence>

            {/* Grand total row */}
            <tr className="border-t-2 border-green-600/30 bg-green-900/15">
              <td colSpan={fieldCount}
                  className="sticky right-0 z-10 bg-[#0a200f] px-3 py-2.5 text-right
                             text-[10px] font-bold text-green-300 backdrop-blur-sm">
                الإجمالي الكلي
              </td>
              <td className="px-3 py-2.5 text-center tabular-nums font-extrabold text-green-300">
                {fmt(grandTotal, config.aggFn)}
              </td>
            </tr>
          </tbody>
        </table>
      </TableShell>
    );
  }

  // MODE 2 — cols only → single data row
  if (mode === 2) {
    const singleRow = leafRows[0];
    return (
      <TableShell>
        <table className="w-full text-xs" style={{ tableLayout: "auto" }}>
          <colgroup>
            <col style={{ minWidth: "6rem" }} />
            {colKeys.map((ck) => <col key={ck} style={{ minWidth: "5.5rem" }} />)}
            <col style={{ minWidth: "5rem" }} />
          </colgroup>

          <thead className="sticky top-0 z-20">
            <tr className="border-b border-green-700/30 bg-[#0a1a10]">
              <th className={`${thCls} sticky right-0 z-30 bg-[#0a1a10] text-right text-green-400/70`}>
                {config.colFields.join(" › ")}
              </th>
              {colKeys.map((ck) => (
                <th key={ck} className={`${thCls} text-center text-blue-300/60`} title={ck}>
                  <span className="block truncate max-w-[8rem]">{ck}</span>
                </th>
              ))}
              <th className={`${thCls} text-center text-green-300/80`}>الإجمالي</th>
            </tr>
          </thead>

          <tbody>
            <tr className="border-b border-green-700/10">
              <td className="sticky right-0 z-10 bg-[#071210]/80 px-3 py-2.5 text-right
                             text-xs font-bold text-green-300 backdrop-blur-sm border-r border-green-700/20">
                الإجمالي
              </td>
              {colKeys.map((ck) => {
                const val = singleRow?.cells[ck] ?? 0;
                return (
                  <td key={ck}
                      className="px-3 py-2.5 text-center tabular-nums font-semibold text-green-300/80"
                      style={{ background: heatBg(val, minVal, maxVal) }}>
                    {fmt(val, config.aggFn)}
                  </td>
                );
              })}
              <td className="px-3 py-2.5 text-center tabular-nums font-extrabold text-green-300">
                {fmt(grandTotal, config.aggFn)}
              </td>
            </tr>
          </tbody>
        </table>
      </TableShell>
    );
  }

  // MODE 3 — full pivot (rows + cols)
  return (
    <TableShell>
      <table className="w-full text-xs" style={{ tableLayout: "auto" }}>
        <colgroup>
          {config.rowFields.map((_, fi) => (
            <col key={`rf-${fi}`} style={{ minWidth: fi === 0 ? "9rem" : "7rem" }} />
          ))}
          {colKeys.map((ck) => <col key={ck} style={{ minWidth: "5.5rem" }} />)}
          <col style={{ minWidth: "5rem" }} />
        </colgroup>

        <thead className="sticky top-0 z-20">
          <tr className="border-b border-green-700/30 bg-[#0a1a10]">
            {config.rowFields.map((field, fi) => (
              <th key={fi}
                  className={`${thCls} text-right text-green-400/70 truncate
                    ${fi === 0 ? "sticky right-0 z-30 bg-[#0a1a10]" : ""}`}>
                {field}
              </th>
            ))}
            {colKeys.map((ck) => (
              <th key={ck} className={`${thCls} text-center text-blue-300/60`} title={ck}>
                <span className="block truncate max-w-[8rem]">{ck}</span>
              </th>
            ))}
            <th className={`${thCls} text-center text-green-300/80`}>الإجمالي</th>
          </tr>
        </thead>

        <tbody>
          <AnimatePresence mode="sync">
            {leafRows.length === 0 ? (
              <tr>
                <td colSpan={fieldCount + colKeys.length + 1}
                    className="py-16 text-center text-white/20">
                  لا توجد بيانات مطابقة
                </td>
              </tr>
            ) : (
              leafRows.map((row, rowIdx) => (
                <motion.tr key={rowIdx}
                  initial={{ opacity: 0, x: 5 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.15, delay: Math.min(rowIdx, 25) * 0.016 }}
                  className="group border-b border-green-700/10 hover:bg-white/[0.025] transition-colors">

                  {config.rowFields.map((_, fi) => {
                    const span = rowspans[rowIdx]?.[fi] ?? 1;
                    if (span === 0) return null;
                    const val = row.rowFieldValues[fi] ?? "";
                    return (
                      <td key={fi}
                          rowSpan={span > 1 ? span : undefined}
                          title={val}
                          className={`px-3 py-2 text-right align-top font-medium truncate transition-colors
                            ${fi === 0
                              ? "sticky right-0 z-10 bg-[#071210]/80 text-white/75 text-xs backdrop-blur-sm group-hover:bg-[#0d1f14]/80 border-r border-green-700/20"
                              : "text-white/55 text-[11px] pl-5"}`}>
                        {fi === 0 && span > 1 && (
                          <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-green-500/60 align-middle" />
                        )}
                        {val}
                      </td>
                    );
                  })}

                  {colKeys.map((ck) => {
                    const val = row.cells[ck] ?? 0;
                    return (
                      <td key={ck}
                          className="px-2 py-2 text-center tabular-nums text-white/60"
                          style={{ background: val > 0 ? heatBg(val, minVal, maxVal) : "" }}>
                        {val > 0 ? fmt(val, config.aggFn) : <span className="text-white/15">·</span>}
                      </td>
                    );
                  })}

                  <td className="px-2 py-2 text-center tabular-nums font-semibold text-green-300/75">
                    {fmt(row.rowTotal, config.aggFn)}
                  </td>
                </motion.tr>
              ))
            )}
          </AnimatePresence>

          {leafRows.length > 0 && (
            <tr className="border-t-2 border-green-600/30 bg-green-900/15">
              <td colSpan={fieldCount}
                  className="sticky right-0 z-10 bg-[#0a200f] px-3 py-2.5 text-right
                             text-[10px] font-bold text-green-300 backdrop-blur-sm">
                الإجمالي الكلي
              </td>
              {colKeys.map((ck) => (
                <td key={ck}
                    className="px-2 py-2.5 text-center tabular-nums font-semibold text-green-300/75">
                  {fmt(colTotals[ck] ?? 0, config.aggFn)}
                </td>
              ))}
              <td className="px-2 py-2.5 text-center tabular-nums font-extrabold text-green-300">
                {fmt(grandTotal, config.aggFn)}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </TableShell>
  );
}