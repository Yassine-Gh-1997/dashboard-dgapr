"use client";

import React, { useState }                from "react";
import { motion, AnimatePresence }        from "framer-motion";
import { useParams, useRouter }           from "next/navigation";
import { Edit, Users, ArrowRight }        from "lucide-react";

import { useGroup, useUpdateGroup }       from "@/hooks/useGroups";
import GroupForm                          from "@/components/groups/GroupForm";
import { FloatingOrb }                    from "@/components/ui/floatingOrb";
import { Toast }                          from "@/components/ui/toast"; // 👈 جديد

// ① FixedBackground
function FixedBackground() {
  return (
    <>
      <div className="fixed inset-0 z-0 bg-gradient-to-br from-black via-green-800 to-black" />
      <FloatingOrb style={{ position:"fixed", width:500, height:500, background:"#16a34a", top:-150, right:-150, zIndex:0 }} />
      <FloatingOrb style={{ position:"fixed", width:350, height:350, background:"#15803d", bottom:-100, left:-100,  zIndex:0 }} />
      <FloatingOrb style={{ position:"fixed", width:200, height:200, background:"#166534", top:"40%",  left:"50%",  zIndex:0 }} />
    </>
  );
}

// ② BackButton
function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick}
      className="flex items-center gap-2 text-white/35 hover:text-white/70
                 text-sm transition-colors duration-150 group mb-6">
      <motion.span className="group-hover:-translate-x-1 transition-transform duration-150">
        <ArrowRight size={14} />
      </motion.span>
      العودة للمجموعات
    </button>
  );
}

// EditGroupPage — المكوّن الرئيسي
export default function EditGroupPage() {
  const params = useParams();
  const router = useRouter();
  const id     = Number(params?.id);

  const { data: group, isLoading } = useGroup(id);
  const update = useUpdateGroup();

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
      await update.mutateAsync({ id, payload });
      showToast("تم حفظ تعديلات المجموعة بنجاح", "success"); // 👈
      router.push("/dashboard/groups");
    } catch (err: any) {
      showToast(err?.message || "حدث خطأ أثناء حفظ التعديلات", "error"); // 👈
    }
  };

  // التوست يُعرض في كل الحالات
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
          <div className="flex flex-col items-center gap-4">
            <motion.div animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
              className="w-10 h-10 rounded-full border-4 border-green-400 border-t-transparent" />
            <p className="text-white/40 text-sm">جارٍ تحميل بيانات المجموعة...</p>
          </div>
        </div>
      </>
    );
  }

  // ── مجموعة غير موجودة ──
  if (!group) {
    return (
      <>
        <FixedBackground />
        {ToastLayer}
        <div className="relative z-10 min-h-screen flex items-center justify-center">
          <div className="flex flex-col items-center gap-3 text-center">
            <Users size={40} className="text-white/20" />
            <p className="text-white/50 font-semibold">لم يتم العثور على المجموعة</p>
            <button onClick={() => router.back()}
              className="mt-2 px-5 py-2 rounded-xl border border-white/15
                         text-white/50 hover:bg-white/10 text-sm transition-all">
              العودة
            </button>
          </div>
        </div>
      </>
    );
  }

  // ── الصفحة الرئيسية ──
  return (
    <>
      <FixedBackground />
      {ToastLayer}

      <div dir="rtl" className="relative z-10 min-h-screen flex items-center justify-center px-4 py-10">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1,  y: 0  }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="w-full max-w-lg bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl p-8"
        >
          <BackButton onClick={() => router.back()} />

          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1,  y: 0  }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="flex flex-col items-center gap-3 mb-8"
          >
            <div className="w-14 h-14 rounded-full bg-green-500/15 border border-green-500/25
                            flex items-center justify-center
                            shadow-[0_0_20px_rgba(74,222,128,0.18)]">
              <Edit size={24} className="text-green-400" />
            </div>

            <h1 className="text-white font-extrabold text-2xl text-center"
                style={{ fontFamily:"'Times New Roman',Times,serif" }}>
              تعديل المجموعة
            </h1>

            <span className="text-white/30 text-xs font-mono">
              {group.name} · #{group.id}
            </span>

            <div className="w-16 h-px bg-gradient-to-r from-transparent via-green-400/40 to-transparent" />
          </motion.div>

          <GroupForm
            id={id}
            initial={{
              name:        group.name,
              description: group.description,
              resources:   group.resources?.map((r) => r.id)   || [],
              permissions: group.permissions?.map((p) => p.id) || [],
            }}
            onSubmit={onSubmit}
            submitLabel="حفظ التعديلات"
          />
        </motion.div>
      </div>
    </>
  );
}