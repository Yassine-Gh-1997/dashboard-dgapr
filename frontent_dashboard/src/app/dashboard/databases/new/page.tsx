"use client";

// ─────────────────────────────────────────────────────────────
// NewDatabasePage.tsx
// نفس المنطق 100% – فقط الثيم تغيّر
//
// ما الذي تغيّر؟
// ① الخلفية: صورة + `loaded` state → FixedBackground أخضر ثابت
// ② العنوان: clip-text أزرق → أبيض + Times New Roman
// ③ البطاقة: gradient أزرق → glass card خضراء
// ④ حقول الإدخال: <Input> من shadcn → GlassInput موحّدة الثيم
// ⑤ زر الإرسال: <Button> أزرق → زر أخضر بنفس النمط
// ⑥ المنطق (useState, handleSubmit, router) لم يتغير
// ─────────────────────────────────────────────────────────────

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Database } from "lucide-react";
import { useCreateDatabase } from "@/hooks/useDbQueries";
import { FloatingOrb } from "@/components/ui/floatingOrb";
import LanguageSelector from "@/components/LanguageSelector";

// ─────────────────────────────────────────────────────────────
// THEME
// ─────────────────────────────────────────────────────────────
const THEME = {
  card: "bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl",
  label: "block text-white/55 text-xs font-bold tracking-wider uppercase mb-1.5",
  input: "w-full px-4 py-2.5 rounded-xl text-sm text-white placeholder-white/35 bg-white/10 border border-white/15 outline-none focus:ring-2 focus:ring-green-400 focus:border-transparent transition",
  btn: "w-full py-3 rounded-xl font-semibold text-white bg-green-500 hover:bg-green-600 transition-all shadow-lg",
  btnOff: "w-full py-3 rounded-xl font-semibold text-white bg-green-800/60 cursor-not-allowed",
  error: "p-3 mb-4 rounded-xl text-sm text-center text-red-300 bg-red-900/30 border border-red-500/25",
} as const;

// ─────────────────────────────────────────────────────────────
// FixedBackground – نفس Login / Profile / NewUserPage
// ─────────────────────────────────────────────────────────────
function FixedBackground() {
  return (
    <>
      <div className="fixed inset-0 z-0 bg-gradient-to-br from-black via-green-800 to-black" />
      <FloatingOrb style={{ position: "fixed", width: 500, height: 500, background: "#16a34a", top: -150, right: -150, zIndex: 0 }} />
      <FloatingOrb style={{ position: "fixed", width: 350, height: 350, background: "#15803d", bottom: -100, left: -100, zIndex: 0 }} />
      <FloatingOrb style={{ position: "fixed", width: 200, height: 200, background: "#166534", top: "40%", left: "50%", zIndex: 0 }} />
    </>
  );
}

// ─────────────────────────────────────────────────────────────
// FormField – حاوية موحّدة (تسمية + حقل)
// نفس المكوّن من UserForm
// ─────────────────────────────────────────────────────────────
function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <span className={THEME.label}>{label}</span>
      {children}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// GlassInput – حقل إدخال بالثيم الأخضر
// يستبدل <Input> من shadcn
// ─────────────────────────────────────────────────────────────
function GlassInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <motion.input
      whileFocus={{ scale: 1.01 }}
      {...(props as any)}
      className={THEME.input}
    />
  );
}

// ─────────────────────────────────────────────────────────────
// NewDatabasePage
// ─────────────────────────────────────────────────────────────
export default function NewDatabasePage() {
  const router = useRouter();
  const createDb = useCreateDatabase();

  // ── الحالة (نفس الأصل) ───────────────────────────────────────
  const [alias, setAlias] = useState("");
  const [dsn, setDsn] = useState("");
  const [minSize, setMinSize] = useState(5);
  const [maxSize, setMaxSize] = useState(20);
  const [error, setError] = useState<string | null>(null);

  // ── معالج الإرسال (نفس الأصل – حُوِّل alert إلى رسالة inline) ─
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await createDb.mutateAsync({ alias, dsn, min_size: minSize, max_size: maxSize });
      router.push("/dashboard/databases");
    } catch (err: any) {
      setError("حدث خطأ أثناء الإنشاء: " + (err?.message || "خطأ غير معروف"));
    }
  };

  const isLoading = createDb.isPending;

  return (
    <>
      {/* خلفية ثابتة */}
      <FixedBackground />

    

      {/* المحتوى */}
      <div dir="rtl" className="relative z-10 min-h-screen flex items-center justify-center px-4 py-10">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className={`w-full max-w-md ${THEME.card} p-8`}
        >

          {/* العنوان */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="flex flex-col items-center gap-3 mb-8"
          >
            <div className="w-14 h-14 rounded-full bg-green-500/15 border border-green-500/25
                            flex items-center justify-center
                            shadow-[0_0_20px_rgba(74,222,128,0.18)]">
              <Database size={24} className="text-green-400" />
            </div>

            <h1
              className="text-white font-extrabold text-2xl text-center"
              style={{ fontFamily: "'Times New Roman', Times, serif" }}
            >
              إنشاء قاعدة بيانات جديدة
            </h1>

            <div className="w-16 h-px bg-gradient-to-r from-transparent via-green-400/40 to-transparent" />
          </motion.div>

          {/* رسالة الخطأ */}
          {error && (
            <motion.p
              role="alert"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className={THEME.error}
            >
              {error}
            </motion.p>
          )}

          {/* النموذج */}
          <form onSubmit={handleSubmit} className="space-y-5">

            <FormField label="الاسم المختصر">
              <GlassInput
                value={alias}
                onChange={(e) => setAlias(e.target.value)}
                placeholder="مثال: main_db"
                required
              />
            </FormField>

            <FormField label="DSN">
              <GlassInput
                value={dsn}
                onChange={(e) => setDsn(e.target.value)}
                placeholder="postgresql://user:pass@host/db"
                required
              />
            </FormField>

            {/* حقلان جنبًا إلى جنب */}
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Min Pool Size">
                <GlassInput
                  type="number"
                  value={minSize}
                  onChange={(e) => setMinSize(Number(e.target.value))}
                  min={1}
                  required
                />
              </FormField>

              <FormField label="Max Pool Size">
                <GlassInput
                  type="number"
                  value={maxSize}
                  onChange={(e) => setMaxSize(Number(e.target.value))}
                  min={1}
                  required
                />
              </FormField>
            </div>

            {/* زر الإرسال */}
            <motion.button
              whileHover={{ scale: isLoading ? 1 : 1.02 }}
              whileTap={{ scale: 0.97 }}
              type="submit"
              disabled={isLoading}
              className={isLoading ? THEME.btnOff : THEME.btn}
            >
              {isLoading ? "جارٍ الإنشاء..." : "إنشاء قاعدة البيانات"}
            </motion.button>
          </form>
        </motion.div>
      </div>
    </>
  );
}
