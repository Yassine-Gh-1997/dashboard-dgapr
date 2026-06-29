/**
 * SingleDatePicker.tsx
 * ─────────────────────
 * A single-date picker with a "جلب البيانات" fetch button.
 * Matches the green glass-morphism aesthetic of DateRangePicker
 * but with only one date input.
 *
 * Props:
 *   date        – currently selected Date | null
 *   onDateChange – called when user picks a new date
 *   onFetch     – called when user clicks the fetch button
 *   loading     – disables the button while fetching
 */
"use client";

import { motion } from "framer-motion";

interface SingleDatePickerProps {
  date:         Date | null;
  onDateChange: (d: Date | null) => void;
  onFetch:      () => void;
  loading:      boolean;
}

/** Format Date → "YYYY-MM-DD" for <input type="date"> value */
function toInputValue(d: Date | null): string {
  if (!d) return "";
  const yyyy = d.getFullYear();
  const mm   = String(d.getMonth() + 1).padStart(2, "0");
  const dd   = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

/** Parse "YYYY-MM-DD" from input back to Date */
function fromInputValue(v: string): Date | null {
  if (!v) return null;
  const [y, m, d] = v.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function SingleDatePicker({
  date,
  onDateChange,
  onFetch,
  loading,
}: SingleDatePickerProps) {
  const canFetch = !!date && !loading;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="flex flex-wrap items-end gap-3 rounded-2xl border border-green-700/20
                 bg-white/[0.03] p-4 backdrop-blur-sm"
    >
      {/* Date input */}
      <div className="flex flex-col gap-1.5 flex-1 min-w-40">
        <label className="text-[10px] font-bold uppercase tracking-widest text-white/40">
          التاريخ
        </label>
        <div className="relative">
          {/* Calendar icon */}
          <svg
            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4
                       -translate-y-1/2 text-green-400/40"
            viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
          >
            <rect x="3" y="4" width="18" height="18" rx="3" />
            <line x1="3" y1="9" x2="21" y2="9" />
            <line x1="8" y1="2" x2="8" y2="6" strokeLinecap="round" />
            <line x1="16" y1="2" x2="16" y2="6" strokeLinecap="round" />
          </svg>
          <input
            type="date"
            value={toInputValue(date)}
            onChange={(e) => onDateChange(fromInputValue(e.target.value))}
            className="h-10 w-full rounded-xl border border-green-700/25 bg-[#071a0f]
                       pr-9 pl-3 text-sm text-white/80 outline-none transition-all
                       focus:border-green-500/50 focus:ring-1 focus:ring-green-500/20
                       scheme-dark cursor-pointer"
          />
        </div>
      </div>

      {/* Fetch button */}
      <motion.button
        onClick={onFetch}
        disabled={!canFetch}
        whileHover={canFetch ? { scale: 1.03 } : {}}
        whileTap={canFetch ? { scale: 0.97 } : {}}
        className="flex h-10 items-center gap-2 rounded-xl border border-green-600/30
                   bg-green-700/20 px-5 text-sm font-semibold text-green-300
                   backdrop-blur-sm transition-all duration-200
                   hover:border-green-500/50 hover:bg-green-700/35
                   disabled:cursor-not-allowed disabled:opacity-30"
      >
        {loading ? (
          <>
            <svg
              className="h-4 w-4 animate-spin"
              viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
            >
              <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
              <path d="M12 2a10 10 0 0 1 10 10" strokeLinecap="round" />
            </svg>
            جارٍ الجلب…
          </>
        ) : (
          <>
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none"
                 stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            جلب البيانات
          </>
        )}
      </motion.button>
    </motion.div>
  );
}