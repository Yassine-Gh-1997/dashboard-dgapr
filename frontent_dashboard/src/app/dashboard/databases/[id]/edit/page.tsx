"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { motion } from "framer-motion";
import { DatabaseZap } from "lucide-react";
import { useDatabase, useUpdateDatabase } from "@/hooks/useDbQueries";
import { FixedBackground, FloatingOrb } from "@/components/ui/floatingOrb";
import LanguageSelector from "@/components/LanguageSelector";
import { GlassInput } from "@/components/ui/input";

const THEME = {
  card: "bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl",
  label:
    "block text-white/55 text-xs font-bold tracking-wider uppercase mb-1.5",
  btn: "w-full py-3 rounded-xl font-semibold text-white bg-green-500 hover:bg-green-600 transition-all shadow-lg",
  btnOff:
    "w-full py-3 rounded-xl font-semibold text-white bg-green-800/60 cursor-not-allowed",
  spinner: "border-green-400 border-t-transparent",
} as const;

function FormField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <span className={THEME.label}>{label}</span>
      {children}
    </div>
  );
}

export default function EditDatabasePage() {
  const router = useRouter();
  const { id } = useParams() as { id: string };

  // ── جلب البيانات وتحديثها (نفس الأصل) ──────────────────────
  const { data, isLoading } = useDatabase(Number(id));
  const updateDb = useUpdateDatabase();

  // ── حالة النموذج (نفس الأصل) ────────────────────────────────
  const [form, setForm] = useState({
    alias: "",
    dsn: "",
    min_size: 5,
    max_size: 20,
    query_count: 0,
  });

  // تعبئة الحقول عند وصول البيانات (نفس الأصل)
  useEffect(() => {
    if (data) {
      setForm({
        alias: data.alias,
        dsn: data.dsn,
        min_size: data.min_size,
        max_size: data.max_size,
        query_count: data.query_count || 0,
      });
    }
  }, [data]);

  // ── معالج التغيير (نفس الأصل) ───────────────────────────────
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: name.includes("size") ? Number(value) : value,
    }));
  };

  // ── معالج الإرسال (نفس الأصل) ───────────────────────────────
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateDb.mutate(
      {
        id: Number(id),
        payload: {
          alias: form.alias,
          dsn: form.dsn,
          min_size: form.min_size,
          max_size: form.max_size,
        },
      },
      {
        onSuccess: (updated) => {
          // تحديث النموذج بالبيانات الجديدة ثم العودة
          setForm({
            alias: updated.alias,
            dsn: updated.dsn,
            min_size: updated.min_size,
            max_size: updated.max_size,
            query_count: updated.query_count || 0,
          });
          router.push("/dashboard/databases");
        },
      },
    );
  };

  const isSaving = updateDb.isPending;

  // ── شاشة التحميل ─────────────────────────────────────────────
  if (isLoading) {
    return (
      <>
        <FixedBackground />
        <div className="relative z-10 min-h-screen flex items-center justify-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
            className={`w-10 h-10 rounded-full border-4 ${THEME.spinner}`}
          />
        </div>
      </>
    );
  }

  return (
    <>
      {/* خلفية ثابتة */}
      <FixedBackground />

      {/* المحتوى */}
      <div
        dir="rtl"
        className="relative z-10 min-h-screen flex items-center justify-center px-4 py-10"
      >
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className={`w-full max-w-md ${THEME.card} p-8`}
        >
          {/* العنوان – أيقونة دائرية + نص */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="flex flex-col items-center gap-3 mb-8"
          >
            <div
              className="w-14 h-14 rounded-full bg-green-500/15 border border-green-500/25
                            flex items-center justify-center
                            shadow-[0_0_20px_rgba(74,222,128,0.18)]"
            >
              <DatabaseZap size={24} className="text-green-400" />
            </div>

            <h1
              className="text-white font-extrabold text-2xl text-center"
              style={{ fontFamily: "'Times New Roman', Times, serif" }}
            >
              تعديل قاعدة البيانات
            </h1>

            {/* الاسم الحالي كـ subtitle */}
            {form.alias && (
              <p className="text-green-400/70 text-sm font-mono">
                {form.alias}
              </p>
            )}

            <div className="w-16 h-px bg-gradient-to-r from-transparent via-green-400/40 to-transparent" />
          </motion.div>

          {/* النموذج */}
          <form onSubmit={handleSubmit} className="space-y-5">
            <FormField label="الاسم المختصر">
              <GlassInput
                name="alias"
                value={form.alias}
                onChange={handleChange}
                placeholder="مثال: main_db"
                required
              />
            </FormField>

            <FormField label="DSN">
              <GlassInput
                name="dsn"
                value={form.dsn}
                onChange={handleChange}
                placeholder="postgresql://user:pass@host/db"
                required
              />
            </FormField>

            {/* Min/Max Pool Size جنبًا إلى جنب */}
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Min Pool Size">
                <GlassInput
                  name="min_size"
                  type="number"
                  value={form.min_size}
                  onChange={handleChange}
                  min={1}
                  required
                />
              </FormField>

              <FormField label="Max Pool Size">
                <GlassInput
                  name="max_size"
                  type="number"
                  value={form.max_size}
                  onChange={handleChange}
                  min={1}
                  required
                />
              </FormField>
            </div>

            {/* عدد الاستعلامات – قراءة فقط، يُعرض كمعلومة */}
            <FormField label="عدد الاستعلامات">
              <GlassInput
                name="query_count"
                type="number"
                value={form.query_count}
                disabled
                readOnly
              />
            </FormField>

            {/* زر الحفظ */}
            <motion.button
              whileHover={{ scale: isSaving ? 1 : 1.02 }}
              whileTap={{ scale: 0.97 }}
              type="submit"
              disabled={isSaving}
              className={isSaving ? THEME.btnOff : THEME.btn}
            >
              {isSaving ? "جارٍ الحفظ..." : "حفظ التغييرات"}
            </motion.button>
          </form>
        </motion.div>
      </div>
    </>
  );
}
