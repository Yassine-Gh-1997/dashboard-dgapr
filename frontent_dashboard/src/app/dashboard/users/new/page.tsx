"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { UserPlus } from "lucide-react";
import { useCreateUser } from "@/hooks/useUsers";
import UserForm from "@/components/users/UserForm";
import { FixedBackground, FloatingOrb } from "@/components/ui/floatingOrb";
import { BackButton } from "@/components/ui/button";
import { Toast } from "@/components/ui/toast"; // 👈 جديد

const THEME = {
  card: "bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl",
  spinner: "border-green-400 border-t-transparent",
} as const;

export default function NewUserPage() {
  const create = useCreateUser();
  const router = useRouter();

  // 👇 حالة التوست
  const [toast, setToast] = useState<{
    msg: string;
    type: "success" | "error";
  } | null>(null);
  const showToast = (msg: string, type: "success" | "error") =>
    setToast({ msg, type });

  // معالج الإرسال
  const onSubmit = async (payload: any) => {
    try {
      await create.mutateAsync(payload);
      showToast("تم إنشاء المستخدم بنجاح", "success"); // 👈
      router.push("/dashboard/users");
    } catch (err: any) {
      showToast(err?.message || "حدث خطأ أثناء إنشاء المستخدم", "error"); // 👈
    }
  };

  return (
    <>
      {/* خلفية ثابتة */}
      <FixedBackground />

      {/* 👇 عرض التوست */}
      <AnimatePresence>
        {toast && (
          <Toast msg={toast.msg} type={toast.type} onDone={() => setToast(null)} />
        )}
      </AnimatePresence>

      {/* المحتوى */}
      <div
        dir="rtl"
        className="relative z-10 min-h-screen flex items-center justify-center px-4 py-10"
      >
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className={`w-full max-w-lg ${THEME.card} p-8`}
        >
          <BackButton onClick={() => router.back()} label={"العودة"} />

          {/* العنوان */}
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
              <UserPlus size={24} className="text-green-400" />
            </div>

            <h1
              className="text-white font-extrabold text-2xl text-center"
              style={{ fontFamily: "'Times New Roman', Times, serif" }}
            >
              إنشاء مستخدم جديد
            </h1>

            <div className="w-16 h-px bg-gradient-to-r from-transparent via-green-400/40 to-transparent" />
          </motion.div>

          {/* النموذج */}
          <UserForm
            showPassword
            onSubmit={onSubmit}
            submitLabel="إنشاء المستخدم"
          />
        </motion.div>
      </div>
    </>
  );
}