"use client";

import React, { useState }       from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter }             from "next/navigation";
import { Users, ArrowRight }     from "lucide-react";

import GroupForm                 from "@/components/groups/GroupForm";
import { useCreateGroup }        from "@/hooks/useGroups";
import { FixedBackground, FloatingOrb } from "@/components/ui/floatingOrb";
import { Toast }                 from "@/components/ui/toast"; // 👈 جديد

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-2 text-white/35 hover:text-white/70
                 text-sm transition-colors duration-150 group mb-6"
    >
      <motion.span className="group-hover:-translate-x-1 transition-transform duration-150">
        <ArrowRight size={14} />
      </motion.span>
      العودة للمجموعات
    </button>
  );
}

export default function NewGroupPage() {
  const router = useRouter();
  const create = useCreateGroup();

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
      showToast("تم إنشاء المجموعة بنجاح", "success"); // 👈
      router.push("/dashboard/groups");
    } catch (err: any) {
      showToast(err?.message || "حدث خطأ أثناء إنشاء المجموعة", "error"); // 👈
    }
  };

  return (
    <>
      {/* ① الخلفية */}
      <FixedBackground />

      {/* 👇 عرض التوست */}
      <AnimatePresence>
        {toast && (
          <Toast msg={toast.msg} type={toast.type} onDone={() => setToast(null)} />
        )}
      </AnimatePresence>

      <div dir="rtl" className="relative z-10 min-h-screen flex items-center justify-center px-4 py-10">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1,  y: 0  }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="w-full max-w-lg bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl p-8"
        >
          {/* زر العودة */}
          <BackButton onClick={() => router.back()} />

          {/* رأس البطاقة */}
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1,  y: 0  }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="flex flex-col items-center gap-3 mb-8"
          >
            <div className="w-14 h-14 rounded-full bg-green-500/15 border border-green-500/25
                            flex items-center justify-center
                            shadow-[0_0_20px_rgba(74,222,128,0.18)]">
              <Users size={24} className="text-green-400" />
            </div>

            <h1 className="text-white font-extrabold text-2xl text-center"
                style={{ fontFamily: "'Times New Roman',Times,serif" }}>
              إنشاء مجموعة جديدة
            </h1>

            <div className="w-16 h-px bg-gradient-to-r from-transparent via-green-400/40 to-transparent" />
          </motion.div>

          {/* ② نموذج المجموعة */}
          <GroupForm onSubmit={onSubmit} submitLabel="إنشاء المجموعة" />
        </motion.div>
      </div>
    </>
  );
}