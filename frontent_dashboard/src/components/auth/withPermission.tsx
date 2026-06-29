"use client";

// ─────────────────────────────────────────────────────────────
//  components/auth/withPermission.tsx
//
//  ما الذي تغيّر؟
//  ① NoPermissionPage — تصميم كامل بدل الأيقونة والنص البسيطين
//     • FixedBackground (نفس Login/Profile)
//     • بطاقة glass مركزية
//     • أيقونة ShieldOff داخل دائرة متوهجة
//     • عنوان + وصف + زر للرجوع
//  ② HOC withPermission — لم يتغير أبدًا
// ─────────────────────────────────────────────────────────────

import React               from "react";
import { motion }          from "framer-motion";
import { ShieldOff, ArrowRight, ArrowLeft } from "lucide-react";
import { useRouter }       from "next/navigation";
import { useAuth }         from "@/context/AuthContext";
import { useI18n }         from "@/context/I18nContext";
import { FloatingOrb }     from "@/components/ui/floatingOrb";

// ─────────────────────────────────────────────────────────────
//  FixedBackground — نفس Login/Profile/NewUserPage
// ─────────────────────────────────────────────────────────────
function FixedBackground() {
  return (
    <>
      <div className="fixed inset-0 z-0 bg-gradient-to-br from-black via-green-800 to-black" />
      <FloatingOrb style={{ position: "fixed", width: 500, height: 500, background: "#16a34a", top: -150, right: -150, zIndex: 0 }} />
      <FloatingOrb style={{ position: "fixed", width: 350, height: 350, background: "#15803d", bottom: -100, left: -100,  zIndex: 0 }} />
      <FloatingOrb style={{ position: "fixed", width: 200, height: 200, background: "#166534", top: "40%",  left: "50%",  zIndex: 0 }} />
    </>
  );
}

// ─────────────────────────────────────────────────────────────
//  NoPermissionPage — صفحة 403 بالثيم الأخضر الداكن
// ─────────────────────────────────────────────────────────────
function NoPermissionPage() {
  const router = useRouter();
  const { locale } = useI18n();
  const isRtl = locale === "ar";

  // أيقونة الرجوع تتغير حسب اتجاه اللغة
  const BackIcon = isRtl ? ArrowLeft : ArrowRight;

  return (
    <>
      <FixedBackground />

      <div
        dir={isRtl ? "rtl" : "ltr"}
        className="relative z-10 min-h-screen flex items-center justify-center px-4"
      >
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.97 }}
          animate={{ opacity: 1, y: 0,  scale: 1    }}
          transition={{ duration: 0.55, ease: "easeOut" }}
          className="w-full max-w-md
                     bg-white/10 backdrop-blur-xl
                     border border-white/20
                     rounded-2xl shadow-2xl
                     p-8 flex flex-col items-center gap-6 text-center"
        >

          {/* ── الأيقونة المتوهجة ── */}
          <motion.div
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1,   opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.1, type: "spring", stiffness: 120 }}
            className="relative"
          >
            {/* هالة توهج خارجية */}
            <div className="absolute inset-0 rounded-full bg-red-500/20
                            blur-2xl scale-150 animate-pulse" />

            {/* الدائرة الرئيسية */}
            <div className="relative w-24 h-24 rounded-full
                            bg-red-500/10 border border-red-500/30
                            flex items-center justify-center
                            shadow-[0_0_40px_rgba(239,68,68,0.25)]">
              <ShieldOff className="w-10 h-10 text-red-400" strokeWidth={1.5} />
            </div>

            {/* كود الخطأ — علامة عائمة فوق الأيقونة */}
            <motion.span
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1,  y: 0  }}
              transition={{ delay: 0.35 }}
              className="absolute -top-2 -right-2
                         px-2 py-0.5 rounded-full text-xs font-black
                         bg-red-500/20 border border-red-500/30 text-red-300"
            >
              403
            </motion.span>
          </motion.div>

          {/* ── النصوص ── */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1,  y: 0  }}
            transition={{ delay: 0.2, duration: 0.4 }}
            className="space-y-2"
          >
            <h1
              className="text-white font-extrabold text-2xl"
              style={{ fontFamily: "'Times New Roman', Times, serif" }}
            >
              غير مصرّح بالوصول
            </h1>

            <p className="text-white/45 text-sm leading-relaxed max-w-xs mx-auto">
              ليس لديك الصلاحيات الكافية للوصول إلى هذه الصفحة.
              تواصل مع مدير النظام إذا كنت تعتقد أن هذا خطأ.
            </p>
          </motion.div>

          {/* ── الفاصل ── */}
          <div className="w-16 h-px bg-gradient-to-r from-transparent via-red-400/30 to-transparent" />

          {/* ── زر الرجوع ── */}
          <motion.button
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1,  y: 0 }}
            transition={{ delay: 0.3, duration: 0.4 }}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => router.back()}
            className="flex items-center gap-2.5
                       px-6 py-2.5 rounded-xl
                       bg-white/8 hover:bg-white/14
                       border border-white/15 hover:border-white/25
                       text-white/70 hover:text-white
                       font-semibold text-sm
                       transition-all duration-200"
          >
            <BackIcon size={16} className="text-green-400" />
            العودة للخلف
          </motion.button>

        </motion.div>
      </div>
    </>
  );
}

// ─────────────────────────────────────────────────────────────
//  withPermission HOC — لم يتغير
// ─────────────────────────────────────────────────────────────
export function withPermission<P extends object>(
  Component:  React.ComponentType<P>,
  permission: string
) {
  return function ProtectedPage(props: P) {
    const { user, hasPermission, loading } = useAuth();

    // جارٍ تحميل الجلسة → انتظر
    if (loading) return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
          className="w-8 h-8 rounded-full border-4 border-green-400 border-t-transparent"
        />
      </div>
    );

    // لا مستخدم → الـ middleware سيتولى التوجيه
    if (!user) return null;

    // مستخدم بدون صلاحية → 403
    if (!hasPermission(permission)) return <NoPermissionPage />;

    return <Component {...props} />;
  };
}