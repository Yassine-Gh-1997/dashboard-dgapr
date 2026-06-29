// ─────────────────────────────────────────────────────────────
//  StatusAlert.tsx
//
//  رسالة الحالة (نجاح / خطأ) بتصميم يناسب الثيم الداكن الأخضر.
//
//  الميزات:
//    ✅ أيقونة + عنوان + نص – بدل نص واحد مسطّح
//    ✅ لا ألوان مشفرة – كل شيء في CONFIG
//    ✅ تختفي تلقائياً بعد 5 ثواني (اختياري)
//    ✅ زر X لإغلاقها يدوياً
//    ✅ حركة دخول وخروج سلسة
//    ✅ قابلة لإعادة الاستخدام في أي صفحة
// ─────────────────────────────────────────────────────────────

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, XCircle, X } from "lucide-react";

// ─────────────────────────────────────────────────────────────
//  النوع – يقبل ReactNode حتى نعرض JSX داخل الرسالة إن أردنا
// ─────────────────────────────────────────────────────────────
export type StatusMessage = {
  type: "success" | "error";
  text: React.ReactNode;
};

// ─────────────────────────────────────────────────────────────
//  CONFIG – كل قرار تصميمي في مكان واحد
//  لتغيير لون النجاح مثلاً: عدّل successBg فقط
// ─────────────────────────────────────────────────────────────
const CONFIG = {
  success: {
    icon:       CheckCircle2,                              // أيقونة النجاح
    iconColor:  "text-green-400",
    bg:         "bg-green-900/40",                         // خلفية شبه شفافة
    border:     "border border-green-500/40",
    titleColor: "text-green-300",
    textColor:  "text-green-200/80",
    closeColor: "text-green-400 hover:text-green-200",
  },
  error: {
    icon:       XCircle,                                   // أيقونة الخطأ
    iconColor:  "text-red-400",
    bg:         "bg-red-900/40",
    border:     "border border-red-500/40",
    titleColor: "text-red-300",
    textColor:  "text-red-200/80",
    closeColor: "text-red-400 hover:text-red-200",
  },
} as const;

// ─────────────────────────────────────────────────────────────
//  StatusAlert – المكوّن الرئيسي
//
//  الخصائص:
//    message     – الرسالة الحالية (null = لا شيء يُعرض)
//    title       – عنوان اختياري فوق النص
//    autoDismiss – عدد الثواني قبل الإغلاق التلقائي (افتراضي: 0 = لا)
//    onDismiss   – دالة تُستدعى عند الإغلاق (لمسح الرسالة من الأعلى)
// ─────────────────────────────────────────────────────────────
export function StatusAlert({
  message,
  title,
  autoDismiss = 0,
  onDismiss,
}: {
  message:      StatusMessage | null;
  title?:       string;
  autoDismiss?: number;
  onDismiss?:   () => void;
}) {
  // حالة محلية للتحكم في الإظهار / الإخفاء
  const [visible, setVisible] = useState(false);

  // كل ما تتغير الرسالة، نُظهرها من جديد
  useEffect(() => {
    if (message) setVisible(true);
  }, [message]);

  // الإغلاق التلقائي بعد N ثانية إذا مُرِّرت autoDismiss
  useEffect(() => {
    if (!message || !autoDismiss) return;
    const timer = setTimeout(handleDismiss, autoDismiss * 1000);
    return () => clearTimeout(timer); // تنظيف عند إلغاء التثبيت
  }, [message, autoDismiss]);

  function handleDismiss() {
    setVisible(false);
    onDismiss?.(); // أخبر الصفحة الأم بالإغلاق
  }

  // إذا لا رسالة أو أُغلقت: لا شيء يُعرض
  if (!message) return null;

  const style = CONFIG[message.type]; // نختار الثيم حسب النوع
  const Icon  = style.icon;

  return (
    // AnimatePresence يتيح حركة الخروج (exit)
    <AnimatePresence>
      {visible && (
        <motion.div
          role="alert"
          initial={{ opacity: 0, y: -8, scale: 0.97 }}
          animate={{ opacity: 1, y: 0,  scale: 1     }}
          exit={{    opacity: 0, y: -8, scale: 0.97  }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className={`
            relative mb-4
            flex items-start gap-3
            p-4 rounded-xl
            backdrop-blur-sm
            ${style.bg} ${style.border}
          `}
        >
          {/* ── الأيقونة (ثابتة على اليسار/اليمين) ─────────── */}
          <Icon
            size={22}
            className={`shrink-0 mt-0.5 ${style.iconColor}`}
          />

          {/* ── النص ────────────────────────────────────────── */}
          <div className="flex-1 min-w-0">
            {/* العنوان الاختياري */}
            {title && (
              <p className={`text-sm font-semibold mb-0.5 ${style.titleColor}`}>
                {title}
              </p>
            )}
            {/* نص الرسالة */}
            <p className={`text-sm leading-relaxed ${style.textColor}`}>
              {message.text}
            </p>
          </div>

          {/* ── زر الإغلاق ──────────────────────────────────── */}
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="إغلاق الرسالة"
            className={`
              shrink-0 mt-0.5
              transition-colors duration-150
              ${style.closeColor}
            `}
          >
            <X size={16} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}