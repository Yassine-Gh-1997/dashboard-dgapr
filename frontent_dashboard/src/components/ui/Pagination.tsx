"use client";

// ─────────────────────────────────────────────────────────────
//  Pagination.tsx – التصفح بين الصفحات
//
//  ما الذي تغيّر؟
//  ① الأزرار: border عادي → glass buttons مع hover أخضر
//  ② نص الصفحة: text-muted عادي → glass badge
//  ③ أزرار الأرقام تظهر حول الصفحة الحالية (window of 5)
//  ④ المنطق الداخلي (حساب الصفحات) لم يتغير
// ─────────────────────────────────────────────────────────────

import React  from "react";
import { motion } from "framer-motion";
import { ChevronRight, ChevronLeft } from "lucide-react";

// ─────────────────────────────────────────────────────────────
//  THEME
// ─────────────────────────────────────────────────────────────
const THEME = {
  // زر الصفحة العادي
  pageBtn:     "w-9 h-9 rounded-xl text-sm font-medium flex items-center justify-center transition-all bg-white/6 border border-white/10 text-white/60 hover:bg-white/12 hover:text-white",
  // زر الصفحة الحالية
  pageBtnActive:"w-9 h-9 rounded-xl text-sm font-semibold flex items-center justify-center bg-green-500/20 border border-green-500/30 text-green-300 shadow-[0_0_10px_rgba(74,222,128,0.2)]",
  // زر السابق/التالي
  navBtn:      "px-3 h-9 rounded-xl text-sm font-medium flex items-center gap-1.5 transition-all bg-white/6 border border-white/10 text-white/60 hover:bg-white/12 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed",
  // معلومات الصفحة
  info:        "px-3 py-1.5 rounded-xl text-xs text-white/40 bg-white/5 border border-white/8",
} as const;

// ─────────────────────────────────────────────────────────────
//  Props (نفس الأصل بالكامل)
// ─────────────────────────────────────────────────────────────
type Props = {
  skip:     number;
  limit:    number;
  total:    number;
  onChange: (skip: number) => void; // ① نفس الـ interface الأصلي
};

// ─────────────────────────────────────────────────────────────
//  Pagination – المكوّن الرئيسي
// ─────────────────────────────────────────────────────────────
export default function Pagination({ skip, limit, total, onChange }: Props) {

  // ── حساب الصفحات (نفس الأصل) ────────────────────────────────
  const page       = Math.floor(skip / limit) + 1;
  const totalPages = Math.max(1, Math.ceil(total / limit));

  // الانتقال لصفحة معينة
  const goto = (p: number) => onChange((p - 1) * limit);

  // ── نافذة الأرقام (5 أرقام حول الصفحة الحالية) ──────────────
  // مثال: الصفحة 7 من 20 → [5, 6, 7, 8, 9]
  const windowSize = 5;
  const half       = Math.floor(windowSize / 2);
  let   start      = Math.max(1, page - half);
  const end        = Math.min(totalPages, start + windowSize - 1);
  if (end - start < windowSize - 1) start = Math.max(1, end - windowSize + 1);
  const pageNumbers = Array.from({ length: end - start + 1 }, (_, i) => start + i);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">

      {/* معلومات الصفحة */}
      <span className={THEME.info}>
        صفحة {page} من {totalPages} — إجمالي: {total}
      </span>

      {/* أزرار التنقل */}
      <div className="flex items-center gap-1.5">

        {/* السابق */}
        <motion.button
          whileTap={{ scale: 0.95 }}
          disabled={page === 1}
          onClick={() => goto(page - 1)}
          className={THEME.navBtn}
        >
          <ChevronRight size={15} />
          السابق
        </motion.button>

        {/* أرقام الصفحات */}
        {pageNumbers.map((p) => (
          <motion.button
            key={p}
            whileTap={{ scale: 0.9 }}
            onClick={() => goto(p)}
            className={p === page ? THEME.pageBtnActive : THEME.pageBtn}
          >
            {p}
          </motion.button>
        ))}

        {/* التالي */}
        <motion.button
          whileTap={{ scale: 0.95 }}
          disabled={page === totalPages}
          onClick={() => goto(page + 1)}
          className={THEME.navBtn}
        >
          التالي
          <ChevronLeft size={15} />
        </motion.button>
      </div>
    </div>
  );
}