/**
 * DateRangePicker.tsx
 * ───────────────────
 * Two beautiful date inputs + a "جلب البيانات" action button.
 * The button is the ONLY thing that triggers a data fetch.
 *
 * Props:
 *   startDate / endDate      — controlled Date state from parent
 *   onStartChange / onEnd… — setters from parent
 *   onFetch                  — called when user clicks the fetch button
 *   loading                  — disables button + shows spinner while fetching
 */
"use client";

import { useAuth } from "@/context/AuthContext";
import { motion } from "framer-motion";

interface DateRangePickerProps {
  startDate: Date | null;
  endDate: Date | null;
  onStartChange: (d: Date | null) => void;
  onEndChange: (d: Date | null) => void;
  onFetch: () => void;
  loading: boolean;
}

function toInputValue(d: Date | null): string {
  if (!d) return "";
  // toISOString gives UTC — use local date parts instead
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function fromInputValue(s: string): Date | null {
  if (!s) return null;
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

// Calendar icon SVG
function CalIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <rect x="3" y="4" width="18" height="18" rx="3" />
      <path d="M3 9h18M8 2v4M16 2v4" strokeLinecap="round" />
    </svg>
  );
}

export function DateRangePicker({
  startDate,
  endDate,
  onStartChange,
  onEndChange,
  onFetch,
  loading,
}: DateRangePickerProps) {
  const canFetch = !!startDate && !!endDate && !loading;
  const { hasPermission } = useAuth();

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.1 }}
      className="flex flex-wrap items-end gap-3"
    >
      {/* ── Start date ── */}
      <DateField
        label="من تاريخ"
        value={toInputValue(startDate)}
        max={toInputValue(endDate)}
        onChange={(s) => onStartChange(fromInputValue(s))}
      />

      {/* Arrow */}
      <div className="mb-3 flex h-10 items-center text-white text-lg select-none">
        ←
      </div>

      {/* ── End date ── */}
      <DateField
        label="إلى تاريخ"
        value={toInputValue(endDate)}
        min={toInputValue(startDate)}
        onChange={(s) => onEndChange(fromInputValue(s))}
      />

      {/* ── Fetch button ── */}
      {hasPermission("view_pivot_table") && (
      <motion.button
        onClick={onFetch}
        disabled={!canFetch}
        whileHover={canFetch ? { scale: 1.04 } : {}}
        whileTap={canFetch ? { scale: 0.97 } : {}}
        className={`
          relative mb-0 flex h-10 items-center gap-2 overflow-hidden rounded-xl px-5
          text-sm font-bold tracking-wide transition-all duration-300
          ${canFetch
            ? "border border-green-500/50 bg-linear-to-br from-green-600/40 to-green-800/30 text-green-200 shadow-lg shadow-green-900/30 hover:shadow-green-700/30"
            : "border border-green-800/30 bg-white/5 text-white/25 cursor-not-allowed"
          }
        `}
      >
        {/* Shimmer sweep on hover */}
        {canFetch && (
          <motion.span
            initial={{ x: "-100%" }}
            whileHover={{ x: "200%" }}
            transition={{ duration: 0.6, ease: "easeInOut" }}
            className="pointer-events-none absolute inset-0 w-1/3
                       bg-linear-to-r from-transparent via-white/10 to-transparent"
          />
        )}

        {loading ? (
          <>
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-green-400/30 border-t-green-300" />
            <span>جاري الجلب…</span>
          </>
        ) : (
          <>
            {/* Download / fetch icon */}
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path d="M12 3v13M7 11l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M4 20h16" strokeLinecap="round" />
            </svg>
            <span>جلب البيانات</span>
          </>
        )}
      </motion.button>
      )}
    </motion.div>
  );
}

// ── Shared single date field ──────────────────────────────────────────────────
function DateField({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: string;
  min?: string;
  max?: string;
  onChange: (s: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-semibold tracking-widest text-green-500/50 uppercase">
        {label}
      </label>

      {/* Glass card wrapping the input */}
      <div className="group relative flex h-10 items-center gap-2.5 rounded-xl
                      border border-green-700/30 bg-gradient-to-br from-white/[0.06] to-white/[0.02]
                      px-3 backdrop-blur-sm ring-0 ring-green-500/0
                      transition-all duration-200
                      focus-within:border-green-500/60 focus-within:ring-1 focus-within:ring-green-500/20
                      hover:border-green-600/50">
        {/* Icon */}
        <span className="shrink-0 text-green-500/50 transition-colors group-focus-within:text-green-400">
          <CalIcon />
        </span>

        {/* Actual input — hidden native chrome, our styling shows */}
        <input
          type="date"
          value={value}
          min={min}
          max={max}
          onChange={(e) => onChange(e.target.value)}
          className="w-36 bg-transparent text-sm text-white/80 outline-none
                     [color-scheme:dark] cursor-pointer"
        />
      </div>
    </div>
  );
}