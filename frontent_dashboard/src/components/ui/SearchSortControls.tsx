"use client";

// ─────────────────────────────────────────────────────────────
//  SearchSortControls.tsx – بحث فوري مع debounce
//  (نفس النسخة السابقة، بدون تغيير)
// ─────────────────────────────────────────────────────────────

import React, { useState, useEffect, useRef } from "react";
import { Search, ArrowUpDown, X }              from "lucide-react";
import { motion }                              from "framer-motion";

const THEME = {
  input:  "bg-white/10 border border-white/20 text-white placeholder-white/40 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-green-400 focus:border-transparent transition backdrop-blur-sm",
  select: "bg-white/10 border border-white/20 text-white rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-green-400 transition backdrop-blur-sm appearance-none cursor-pointer",
  label:  "text-white/50 text-xs font-bold tracking-wider uppercase",
  icon:   "absolute top-1/2 -translate-y-1/2 text-white/35 pointer-events-none",
} as const;

// مدة الانتظار: 350ms بعد آخر حرف → يرسل البحث
const DEBOUNCE_MS = 350;

type Props<T extends string> = {
  initialSearch?: string;
  onSearch:       (q: string) => void;
  onSortChange:   (sort_by: T, sort_order: "asc" | "desc") => void;
  sortOptions:    { label: string; value: T }[];
};

function SelectWrapper({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative">
      {children}
      <ArrowUpDown size={13} className={`${THEME.icon} left-3`} />
    </div>
  );
}

export default function SearchSortControls<T extends string>({
  initialSearch = "",
  onSearch,
  onSortChange,
  sortOptions,
}: Props<T>) {
  const [q,      setQ]      = useState(initialSearch);
  const [sortBy, setSortBy] = useState<T>(sortOptions[0].value);
  const [order,  setOrder]  = useState<"asc" | "desc">("asc");
  const timerRef            = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => onSearch(q), DEBOUNCE_MS);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [q]);

  const clearSearch = () => { setQ(""); onSearch(""); };

  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-end gap-3 w-full sm:w-auto">

      {/* حقل البحث */}
      <div className="flex flex-col gap-1 w-full sm:w-auto">
        <span className={THEME.label}>بحث في كل الأعمدة</span>
        <div className="relative">
          <Search size={15} className={`${THEME.icon} right-3`} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="اسم، بريد، لغة، مجموعة..."
            className={`${THEME.input} w-56 md:w-72 pr-9 ${q ? "pl-8" : "pl-3"}`}
          />
          {q && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              onClick={clearSearch}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/70 transition-colors"
            >
              <X size={14} />
            </motion.button>
          )}
        </div>
      </div>

      {/* الترتيب */}
      <div className="flex flex-col gap-1">
        <span className={THEME.label}>ترتيب</span>
        <div className="flex gap-2">
          <SelectWrapper>
            <select
              value={sortBy}
              onChange={(e) => {
                const v = e.target.value as T;
                setSortBy(v);
                onSortChange(v, order);
              }}
              className={`${THEME.select} pl-8 pr-3`}
            >
              {sortOptions.map((opt) => (
                <option key={opt.value} value={opt.value} className="bg-green-950 text-white">
                  {opt.label}
                </option>
              ))}
            </select>
          </SelectWrapper>

          <SelectWrapper>
            <select
              value={order}
              onChange={(e) => {
                const v = e.target.value as "asc" | "desc";
                setOrder(v);
                onSortChange(sortBy, v);
              }}
              className={`${THEME.select} pl-8 pr-3`}
            >
              <option value="asc"  className="bg-green-950 text-white">تصاعدي ↑</option>
              <option value="desc" className="bg-green-950 text-white">تنازلي ↓</option>
            </select>
          </SelectWrapper>
        </div>
      </div>
    </div>
  );
}
