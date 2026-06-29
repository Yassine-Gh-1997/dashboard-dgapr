"use client";

// ─────────────────────────────────────────────────────────────
//  components/dg-dashboard/DGDashboardShared.tsx
//
//  مكوّنات مشتركة تُعاد استخدامها في DGDashboardContainer:
//  ① PageBackground   — نفس FloatingOrbs + grid من Dashboard
//  ② LoadingScreen    — نفس شاشة التحميل من Dashboard
//  ③ StatCard         — بطاقة إحصائية واحدة (label + value)
//  ④ SectionBlock     — قسم يحتوي عنواناً + شبكة StatCards
//  ⑤ SlideCounter     — "صفحة X من Y" مع خطوط جانبية
//  ⑥ DotIndicators    — نقاط التنقل بين الشرائح
//  ⑦ NavButton        — زر السابق/التالي للـ Swiper
//  ⑧ FooterTimer      — شريط آخر تحديث + عداد تنازلي
// ─────────────────────────────────────────────────────────────

import React from "react";
import { motion } from "framer-motion";
import { FloatingOrb } from "@/components/ui/floatingOrb";

// ─────────────────────────────────────────────────────────────
//  ① PageBackground
// ─────────────────────────────────────────────────────────────
export function PageBackground() {
  return (
    <>
      <FloatingOrb style={{ width: 500, height: 500, background: "#16a34a", top: -150, right: -150 }} />
      <FloatingOrb style={{ width: 350, height: 350, background: "#15803d", bottom: -100, left: -100 }} />
      <FloatingOrb style={{ width: 200, height: 200, background: "#166534", top: "40%", left: "50%" }} />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px)," +
            "linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />
    </>
  );
}

// ─────────────────────────────────────────────────────────────
//  ② LoadingScreen — نفس شاشة التحميل في Dashboard
// ─────────────────────────────────────────────────────────────
export function LoadingScreen() {
  return (
    <div
      dir="rtl"
      className="relative flex min-h-screen items-center justify-center overflow-hidden
                 bg-[radial-gradient(ellipse_at_top,var(--tw-gradient-stops))]
                 from-green-900 via-black to-black"
    >
      <FloatingOrb style={{ width: 400, height: 400, background: "#16a34a", top: -80, left: -80 }} />
      <FloatingOrb style={{ width: 300, height: 300, background: "#15803d", bottom: -60, right: -60 }} />
      <motion.div
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="z-10 flex flex-col items-center gap-6"
      >
        {/* Spinner */}
        <div className="relative h-16 w-16">
          <div className="absolute inset-0 rounded-full border-4 border-green-800" />
          <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-green-400" />
        </div>
        <p className="text-xl font-semibold tracking-wide text-white/80">
          جاري تحميل البيانات…
        </p>
      </motion.div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  ③ StatCard — بطاقة إحصائية واحدة
//    • label  : اسم المؤشر
//    • value  : القيمة (number)
//    • delay  : تأخير الـ animation (stagger)
//    • highlight: هل يُضاء بالأصفر (قيم تحذيرية)
// ─────────────────────────────────────────────────────────────
export function StatCard({
  label,
  value,
  delay = 0,
  highlight = false,
}: {
  label: string;
  value: number;
  delay?: number;
  highlight?: boolean;
}) {
  // تنسيق القيمة: نسبة مئوية أم عدد؟
  const isPercent =
    label.includes("نسبة") ||
    label.includes("الاكتظاظ") ||
    label.includes("الإكتضاض");

  const formatted = isPercent
    ? `${Number(value).toFixed(2)}%`
    : Number(value).toLocaleString("fr-FR");

  // هل القيمة تحذيرية؟ (تحذيرات > 0)
  const isWarning = highlight && value > 0;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.35, delay }}
      whileHover={{ y: -4, scale: 1.02 }}
      className={[
        "group relative overflow-hidden rounded-xl border",
        "bg-white/[0.07] px-4 py-4 text-center shadow-md backdrop-blur-sm",
        "transition-colors duration-200",
        isWarning
          ? "border-red-500/50 animate-pulse hover:border-red-400"
          : "border-green-700/30 hover:border-green-500/60 hover:bg-white/10",
      ].join(" ")}
    >
      {/* توهج داخلي عند hover */}
      <div
        className="pointer-events-none absolute inset-0 rounded-xl opacity-0
                   transition-opacity duration-300 group-hover:opacity-100"
        style={{ boxShadow: "inset 0 0 20px rgba(74,222,128,0.08)" }}
      />

      {/* اسم المؤشر */}
      <div className="mb-3 text-sm font-semibold leading-snug text-white/80 md:text-base">
        {label}
      </div>

      {/* القيمة */}
      <div
        className={[
          "text-2xl font-extrabold tracking-tight md:text-3xl",
          isWarning
            ? "text-red-400"
            : highlight
            ? "animate-pulse bg-gradient-to-r from-yellow-300 to-amber-400 bg-clip-text text-transparent"
            : "text-white",
        ].join(" ")}
      >
        {formatted}
      </div>

      {/* خط سفلي متوهج عند hover */}
      <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r
                      from-transparent via-green-500/40 to-transparent
                      opacity-0 transition-opacity group-hover:opacity-100" />
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────
//  ④ SectionBlock — قسم: عنوان + شبكة StatCards
//    • category   : اسم القسم
//    • data       : { [label]: value }
//    • blockDelay : تأخير ظهور القسم كاملاً
//    • warningCat : هل هذا قسم التحذيرات؟
// ─────────────────────────────────────────────────────────────
export function SectionBlock({
  category,
  data,
  blockDelay = 0,
  warningCat = false,
}: {
  category: string;
  data: Record<string, number>;
  blockDelay?: number;
  warningCat?: boolean;
}) {
  const entries = Object.entries(data);
  // عدد الأعمدة: بحد أقصى 6 ليبقى مقروءاً
  const cols = Math.min(entries.length, 6);

  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: blockDelay }}
      className="relative overflow-hidden rounded-2xl border border-green-700/40
                 bg-white/5 px-5 pb-5 pt-4 shadow-xl backdrop-blur-xl"
    >
      {/* خط علوي متوهج */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px
                      bg-gradient-to-r from-transparent via-green-400/50 to-transparent" />

      {/* عنوان القسم */}
      <div className="mb-5 flex items-center gap-3">
        <div className="h-5 w-1 rounded-full bg-gradient-to-b from-green-400 to-green-700" />
        <h2 className="text-xl font-bold text-white">{category}</h2>
      </div>

      {/* شبكة البطاقات */}
      <div
        className="grid gap-3"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {entries.map(([label, value], i) => (
          <StatCard
            key={label}
            label={label}
            value={value}
            delay={blockDelay + i * 0.05}
            highlight={warningCat}
          />
        ))}
      </div>
    </motion.section>
  );
}

// ─────────────────────────────────────────────────────────────
//  ⑤ SlideCounter — "صفحة X من Y"
// ─────────────────────────────────────────────────────────────
export function SlideCounter({
  current,
  total,
}: {
  current: number;
  total: number;
}) {
  return (
    <div className="mb-5 flex items-center justify-center gap-3">
      <div className="h-px flex-1 bg-gradient-to-r from-transparent to-green-600/40" />
      <span className="rounded-full border border-green-600/40 bg-white/5
                       px-5 py-1 text-sm font-semibold text-green-300 backdrop-blur-sm">
        صفحة {current} من {total}
      </span>
      <div className="h-px flex-1 bg-gradient-to-l from-transparent to-green-600/40" />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  ⑥ DotIndicators — نقاط التنقل (مثل Dashboard)
// ─────────────────────────────────────────────────────────────
export function DotIndicators({
  count,
  active,
  onDotClick,
}: {
  count: number;
  active: number;
  onDotClick: (i: number) => void;
}) {
  return (
    <div className="mt-4 flex justify-center gap-2">
      {Array.from({ length: count }).map((_, i) => (
        <motion.button
          key={i}
          onClick={() => onDotClick(i)}
          animate={{ width: i === active ? 32 : 8, opacity: i === active ? 1 : 0.4 }}
          transition={{ duration: 0.3 }}
          className="h-2 rounded-full bg-green-400"
        />
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  ⑦ NavButton — زر التنقل السابق/التالي
// ─────────────────────────────────────────────────────────────
export const NavButton = React.forwardRef<
  HTMLButtonElement,
  { label: string; symbol: string; side: "right" | "left" }
>(({ label, symbol, side }, ref) => (
  <motion.button
    ref={ref}
    whileHover={{ scale: 1.1 }}
    whileTap={{ scale: 0.92 }}
    type="button"
    aria-label={label}
    className={[
      "absolute top-1/2 z-50 flex h-11 w-11 -translate-y-1/2",
      "items-center justify-center rounded-full",
      "border border-green-600/50 bg-white/5 text-lg text-white",
      "shadow-lg backdrop-blur-sm transition-colors",
      "hover:border-green-400 hover:bg-green-800/30",
      side === "right" ? "-right-1 md:-right-4" : "-left-1 md:-left-4",
    ].join(" ")}
  >
    {symbol}
  </motion.button>
));
NavButton.displayName = "NavButton";

// ─────────────────────────────────────────────────────────────
//  ⑧ FooterTimer — عداد التحديث التلقائي + آخر تحديث
// ─────────────────────────────────────────────────────────────
export function FooterTimer({
  nextRefreshIn,
  lastUpdated,
}: {
  nextRefreshIn: number;
  lastUpdated?: string | null;
}) {
  const mins = Math.floor(nextRefreshIn / 60);
  const secs = (nextRefreshIn % 60).toString().padStart(2, "0");

  return (
    <div className="mt-8 flex flex-col items-center gap-2 text-sm text-gray-400">
      <div className="flex items-center gap-2 rounded-full border border-green-700/40
                      bg-white/5 px-4 py-1.5 backdrop-blur-sm">
        <div className="h-1.5 w-1.5 animate-pulse rounded-full bg-green-500" />
        <span className="text-green-300">
          تحديث تلقائي بعد {mins}:{secs}
        </span>
      </div>
      {lastUpdated && (
        <div className="text-xs text-gray-500 transition-colors hover:text-gray-200">
          آخر تحديث: {new Date(lastUpdated).toLocaleString("ar-DZ")}
        </div>
      )}
    </div>
  );
}