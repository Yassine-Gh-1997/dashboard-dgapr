/**
 * PivotControls.tsx
 * ─────────────────
 * Multi-select checkboxes for rowFields (primary + sub groupings)
 * and colFields (each unique value becomes a column header).
 *
 * Single-select for: valueField, aggFn.
 *
 * HOW MULTI-SELECT WORKS IN THE PIVOT:
 *   rowFields = ["مجلس قضاء", "المؤسسة"]
 *     → First field  = primary row grouping  (merged cell with rowspan)
 *     → Second field = secondary sub-grouping (nested inside primary)
 *
 *   colFields = ["الوضعية"]
 *     → Each unique value of "الوضعية" becomes a column header
 *
 *   The ORDER of selection matters for row fields (determines hierarchy level).
 */
"use client";

import { motion } from "framer-motion";

export type AggFn = "sum" | "avg" | "count" | "min" | "max";

export interface PivotConfig {
  rowFields:  string[];   // multiple → hierarchical merged rows
  colFields:  string[];   // each unique combo → one column
  valueField: string;
  aggFn:      AggFn;
}

const AGG_OPTIONS: { value: AggFn; label: string }[] = [
  { value: "sum",   label: "مجموع" },
  { value: "avg",   label: "متوسط" },
  { value: "count", label: "عدد" },
  { value: "min",   label: "أدنى" },
  { value: "max",   label: "أقصى" },
];

// ── Ordered multi-checkbox selector ──────────────────────────────────────────
// Shows a badge with the order number so the user knows which field is primary
function MultiSelect({
  label,
  hint,
  accentColor,
  columns,
  selected,
  onChange,
}: {
  label: string;
  hint: string;
  accentColor: "green" | "blue";
  columns: string[];
  selected: string[];
  onChange: (vals: string[]) => void;
}) {
  function toggle(col: string) {
    if (selected.includes(col)) {
      onChange(selected.filter((c) => c !== col));
    } else {
      onChange([...selected, col]);
    }
  }

  const isGreen = accentColor === "green";
  const badgeCls    = isGreen ? "bg-green-500 text-black"  : "bg-blue-500 text-black";
  const activeCls   = isGreen
    ? "border-green-500/40 bg-green-500/15 text-green-200"
    : "border-blue-500/40 bg-blue-500/15 text-blue-200";
  const checkboxCls = isGreen ? "bg-green-400" : "bg-blue-400";

  return (
    <div className="flex flex-col gap-2 flex-1 min-w-[10rem]">
      {/* Label */}
      <div className="flex items-center gap-2">
        <span className="text-xs font-bold uppercase tracking-widest text-white/40">
          {label}
        </span>
        {selected.length > 0 && (
          <span className={`rounded-full px-1.5 py-px text-[10px] font-bold leading-none ${badgeCls}`}>
            {selected.length}
          </span>
        )}
      </div>

      {/* Hint */}
      <p className="text-[10px] text-white/25 leading-tight">{hint}</p>

      {/* Scrollable checkbox list */}
      <div
        className="max-h-40 overflow-y-auto rounded-xl border border-white/10
                   bg-white/[0.03] p-2 backdrop-blur-sm"
        style={{ scrollbarWidth: "thin", scrollbarColor: "#166534 transparent" }}
      >
        {columns.length === 0 ? (
          <p className="py-3 text-center text-[10px] text-white/20">جلب البيانات أولاً</p>
        ) : (
          columns.map((col) => {
            const idx    = selected.indexOf(col);
            const active = idx !== -1;

            return (
              <button
                key={col}
                onClick={() => toggle(col)}
                className={`
                  mb-1 flex w-full items-center gap-2 rounded-lg border px-2.5 py-1.5
                  text-right text-xs transition-all duration-150 last:mb-0
                  ${active ? activeCls : "border-transparent text-white/45 hover:bg-white/[0.04] hover:text-white/70"}
                `}
              >
                {/* Order badge / empty checkbox */}
                <span
                  className={`
                    flex h-4 w-4 shrink-0 items-center justify-center rounded text-[9px] font-bold
                    border transition-all
                    ${active ? `${checkboxCls} border-transparent text-black` : "border-white/20 text-white/0"}
                  `}
                >
                  {active ? idx + 1 : ""}
                </span>

                <span className="flex-1 truncate text-right" title={col}>
                  {col}
                </span>
              </button>
            );
          })
        )}
      </div>

      {/* Clear */}
      {selected.length > 0 && (
        <button
          onClick={() => onChange([])}
          className="self-end text-[10px] text-white/20 hover:text-red-400/60 transition-colors"
        >
          مسح الكل ×
        </button>
      )}
    </div>
  );
}

// ── Single <select> ───────────────────────────────────────────────────────────
function SingleSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-xs font-bold uppercase tracking-widest text-white/40">
        {label}
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 rounded-xl border border-green-700/25 bg-[#071a0f] px-3 text-xs
                   text-white/75 outline-none transition-all duration-200
                   focus:border-green-500/50 focus:ring-1 focus:ring-green-500/20
                   [color-scheme:dark] cursor-pointer"
      >
        <option value="" disabled>اختر…</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
interface PivotControlsProps {
  columns:  string[];
  config:   PivotConfig;
  onChange: (c: PivotConfig) => void;
}

export function PivotControls({ columns, config, onChange }: PivotControlsProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.2 }}
      className="rounded-2xl border border-green-700/20 bg-white/[0.03] p-4 backdrop-blur-sm"
    >
      <p className="mb-4 text-[10px] font-bold uppercase tracking-widest text-green-500/40">
        إعدادات الجدول المحوري
      </p>

      <div className="flex flex-wrap gap-5">

        {/* Row fields — ordered multi */}
        <MultiSelect
          label="حقول الصفوف"
          hint="الحقل الأول = التجميع الرئيسي · الثاني = تجميع فرعي (سيتم دمج الخلايا)"
          accentColor="green"
          columns={columns}
          selected={config.rowFields}
          onChange={(rowFields) => onChange({ ...config, rowFields })}
        />

        {/* Divider */}
        <div className="hidden w-px self-stretch bg-white/10 md:block" />

        {/* Col fields — ordered multi */}
        <MultiSelect
          label="حقول الأعمدة"
          hint="كل قيمة فريدة تصبح عموداً في الجدول"
          accentColor="blue"
          columns={columns}
          selected={config.colFields}
          onChange={(colFields) => onChange({ ...config, colFields })}
        />

        {/* Divider */}
        <div className="hidden w-px self-stretch bg-white/10 md:block" />

        {/* Value + Agg stacked */}
        <div className="flex flex-col gap-3">
          <SingleSelect
            label="حقل القيمة"
            value={config.valueField}
            options={columns.map((c) => ({ value: c, label: c }))}
            onChange={(v) => onChange({ ...config, valueField: v })}
          />
          <SingleSelect
            label="دالة التجميع"
            value={config.aggFn}
            options={AGG_OPTIONS}
            onChange={(v) => onChange({ ...config, aggFn: v as AggFn })}
          />
        </div>

      </div>
    </motion.div>
  );
}