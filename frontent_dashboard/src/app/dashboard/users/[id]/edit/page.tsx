"use client";

import React, { useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { UserPen } from "lucide-react";
import { useUser, useUpdateUser } from "@/hooks/useUsers";
import UserForm from "@/components/users/UserForm";
import { FixedBackground, FloatingOrb } from "@/components/ui/floatingOrb";
import { Toast } from "@/components/ui/toast"; // 👈 جديد

const THEME = {
  card: "bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl",
  spinner: "border-green-400 border-t-transparent",
} as const;

export default function EditUserPage() {
  const router = useRouter();
  const params = useParams();
  const id = Number(params.id);

  const { data, isLoading } = useUser(id);
  const update = useUpdateUser();

  // 👇 حالة التوست
  const [toast, setToast] = useState<{
    msg: string;
    type: "success" | "error";
  } | null>(null);
  const showToast = (msg: string, type: "success" | "error") =>
    setToast({ msg, type });

  const onSubmit = async (payload: any) => {
    try {
      await update.mutateAsync({ id, payload });
      showToast("تم حفظ تعديلات المستخدم بنجاح", "success"); // 👈
      router.push("/dashboard/users");
    } catch (err: any) {
      showToast(err?.message || "حدث خطأ أثناء حفظ التعديلات", "error"); // 👈
    }
  };

  // طبقة التوست
  const ToastLayer = (
    <AnimatePresence>
      {toast && (
        <Toast msg={toast.msg} type={toast.type} onDone={() => setToast(null)} />
      )}
    </AnimatePresence>
  );

  // ── شاشة التحميل ──
  if (isLoading) {
    return (
      <>
        <FixedBackground />
        {ToastLayer}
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

  const user = data as any;

  return (
    <>
      {/* خلفية ثابتة */}
      <FixedBackground />
      {ToastLayer}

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
              <UserPen size={24} className="text-green-400" />
            </div>

            <h1
              className="text-white font-extrabold text-2xl text-center"
              style={{ fontFamily: "'Times New Roman', Times, serif" }}
            >
              تعديل المستخدم
            </h1>

            <p className="text-white/45 text-sm text-center">
              عدّل بيانات المستخدم وأدِر صلاحياته
            </p>

            <div className="w-16 h-px bg-gradient-to-r from-transparent via-green-400/40 to-transparent" />
          </motion.div>

          {/* نفس الـ UserForm الأصلي بدون أي تغيير في props */}
          <UserForm
            initial={user}
            onSubmit={onSubmit}
            submitLabel="حفظ التعديلات"
            showPassword={false}
          />
        </motion.div>
      </div>
    </>
  );
}