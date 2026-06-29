"use client";

import React, { useState }              from "react";
import { motion, AnimatePresence }      from "framer-motion";
import { useParams, useRouter }         from "next/navigation";
import Link                             from "next/link";
import { Users, Edit, ArrowRight, Shield, BookOpen } from "lucide-react";

import { useGroup }                     from "@/hooks/useGroups";
import { FloatingOrb }                  from "@/components/ui/floatingOrb";
import { Toast }                        from "@/components/ui/toast"; // 👈 جديد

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

// ③ InfoRow
function InfoRow({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-white/40 text-[11px] font-bold tracking-wider uppercase">
        {label}
      </span>
      <p className="text-white/80 text-sm leading-relaxed">
        {value || <span className="text-white/25 italic">لا يوجد</span>}
      </p>
    </div>
  );
}

// BadgeList
function BadgeList({
  items, emptyText, color = "green",
}: {
  items:     { id: number; name: string }[];
  emptyText: string;
  color?:    "green" | "blue";
}) {
  if (!items?.length)
    return <span className="text-white/25 text-xs italic">{emptyText}</span>;

  const cls = color === "green"
    ? "bg-green-500/12 text-green-300 border-green-500/25"
    : "bg-blue-500/12  text-blue-300  border-blue-500/25";

  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <span key={item.id}
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full border
                      text-[11px] font-semibold ${cls}`}>
          {item.name}
        </span>
      ))}
    </div>
  );
}

// SectionCard
function SectionCard({ title, icon, children }: {
  title: string; icon: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-white/8 bg-white/4 p-4 space-y-3">
      <div className="flex items-center gap-2">
        <span className="text-green-400/70">{icon}</span>
        <h3 className="text-white/60 text-xs font-bold tracking-wider uppercase">{title}</h3>
      </div>
      {children}
    </div>
  );
}

// GroupDetailPage — المكوّن الرئيسي
export default function GroupDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id     = Number(params?.id);

  const { data: group, isLoading } = useGroup(id);

  // 👇 حالة التوست
  const [toast, setToast] = useState<{
    msg: string;
    type: "success" | "error";
  } | null>(null);
  const showToast = (msg: string, type: "success" | "error") =>
    setToast({ msg, type });

  // 👇 توست عند فشل العثور على المجموعة بعد انتهاء التحميل
  React.useEffect(() => {
    if (!isLoading && !group) showToast("لم يتم العثور على المجموعة", "error");
  }, [isLoading, group]);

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
            <p className="text-white/40 text-sm">جارٍ التحميل...</p>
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
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1,  y: 0  }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="w-full max-w-xl bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl p-8"
        >
          <BackButton onClick={() => router.back()} />

          <div className="flex items-start justify-between gap-4 mb-8">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-green-500/15 border border-green-500/25
                              flex items-center justify-center shrink-0
                              shadow-[0_0_16px_rgba(74,222,128,0.15)]">
                <Users size={22} className="text-green-400" />
              </div>
              <div>
                <h1 className="text-white font-extrabold text-xl leading-tight"
                    style={{ fontFamily:"'Times New Roman',Times,serif" }}>
                  {group.name}
                </h1>
                <p className="text-white/30 text-xs mt-0.5">#{group.id}</p>
              </div>
            </div>

            <Link href={`/dashboard/groups/${group.id}/edit`}
              className="flex items-center gap-2 px-4 py-2 rounded-xl shrink-0
                         bg-green-500 hover:bg-green-600
                         text-white font-semibold text-sm shadow-lg
                         transition-all active:scale-95">
              <Edit size={14} />
              تعديل
            </Link>
          </div>

          <div className="h-px bg-gradient-to-r from-transparent via-green-400/20 to-transparent mb-6" />

          <div className="space-y-4">
            <InfoRow label="الوصف" value={group.description} />

            <SectionCard title="الصلاحيات" icon={<Shield size={14} />}>
              <BadgeList
                items={group.permissions ?? []}
                emptyText="لا توجد صلاحيات مرتبطة"
                color="green"
              />
            </SectionCard>

            <SectionCard title="الموارد" icon={<BookOpen size={14} />}>
              <BadgeList
                items={group.resources ?? []}
                emptyText="لا توجد موارد مرتبطة"
                color="blue"
              />
            </SectionCard>
          </div>
        </motion.div>
      </div>
    </>
  );
}