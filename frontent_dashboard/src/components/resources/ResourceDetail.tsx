"use client";

import React          from "react";
import { motion }     from "framer-motion";
import { Shield, Users, Link2, Copy, Check } from "lucide-react";

import { useResource } from "@/hooks/useResources";

// نوع الدالة المشتركة للتوست
type ToastFn = (msg: string, type: "success" | "error") => void;

// ─────────────────────────────────────────────────────────────
//  ① InfoRow
// ─────────────────────────────────────────────────────────────
function InfoRow({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-white/35 text-[10px] font-bold tracking-wider uppercase">
        {label}
      </span>
      <p className="text-white/75 text-sm leading-relaxed">
        {value ?? <span className="text-white/20 italic text-xs">—</span>}
      </p>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  ② UuidRow — عرض UUID مع زر نسخ
// ─────────────────────────────────────────────────────────────
function UuidRow({ value, onToast }: { value?: string | null; onToast?: ToastFn }) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = () => {
    if (!value) return;
    navigator.clipboard
      .writeText(value)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
        onToast?.("تم نسخ الرقم التسلسلي", "success"); // 👈 توست النجاح
      })
      .catch(() => {
        onToast?.("تعذّر نسخ الرقم التسلسلي", "error"); // 👈 توست الخطأ
      });
  };

  return (
    <div className="flex flex-col gap-1">
      <span className="text-white/35 text-[10px] font-bold tracking-wider uppercase">
        الرقم التسلسلي
      </span>
      {value ? (
        <div
          className="group flex items-center justify-between gap-2
                     bg-white/5 border border-white/10 rounded-lg px-3 py-1.5
                     hover:border-green-500/30 hover:bg-white/8 transition-all cursor-pointer"
          onClick={handleCopy}
          title="انقر للنسخ"
        >
          <span className="font-mono text-[10px] text-white/40 tracking-wider truncate">
            {value}
          </span>
          <span className="shrink-0 text-white/20 group-hover:text-green-400 transition-colors">
            {copied
              ? <Check size={11} className="text-green-400" />
              : <Copy size={11} />
            }
          </span>
        </div>
      ) : (
        <span className="text-white/20 italic text-xs">—</span>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  ③ BadgeList
// ─────────────────────────────────────────────────────────────
function BadgeList({
  items, emptyText, color = "green",
}: {
  items:     { id: number; name: string }[];
  emptyText: string;
  color?:    "green" | "blue" | "purple";
}) {
  if (!items?.length)
    return <span className="text-white/20 text-xs italic">{emptyText}</span>;

  const cls = {
    green:  "bg-green-500/12  text-green-300  border-green-500/25",
    blue:   "bg-blue-500/12   text-blue-300   border-blue-500/25",
    purple: "bg-purple-500/12 text-purple-300 border-purple-500/25",
  }[color];

  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <span key={item.id}
          className={`inline-flex items-center px-2 py-0.5 rounded-full border
                      text-[10px] font-semibold ${cls}`}>
          {item.name}
        </span>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  SectionRow
// ─────────────────────────────────────────────────────────────
function SectionRow({ icon, title, children }: {
  icon: React.ReactNode; title: string; children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5">
        <span className="text-white/30">{icon}</span>
        <span className="text-white/35 text-[10px] font-bold tracking-wider uppercase">{title}</span>
      </div>
      {children}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  ResourceDetail — المكوّن الرئيسي
// ─────────────────────────────────────────────────────────────
interface Props {
  resourceId: number;
  onToast?: ToastFn; // 👈 prop جديد
}

export default function ResourceDetail({ resourceId, onToast }: Props) {
  const { data, isLoading, isError } = useResource(resourceId);

  // 👇 إطلاق توست الخطأ عند فشل التحميل (داخل useEffect لتجنّب setState أثناء الـ render)
  React.useEffect(() => {
    if (isError) onToast?.("فشل تحميل تفاصيل المورد", "error");
  }, [isError, onToast]);

  if (isLoading) return (
    <div className="flex items-center justify-center py-10 gap-3">
      <motion.div animate={{ rotate:360 }}
        transition={{ repeat:Infinity, duration:1, ease:"linear" }}
        className="w-6 h-6 rounded-full border-4 border-green-400 border-t-transparent" />
      <span className="text-white/35 text-xs">جارٍ التحميل...</span>
    </div>
  );

  if (isError || !data) return (
    <p className="text-red-400/70 text-xs text-center py-6">
      فشل تحميل التفاصيل
    </p>
  );

  return (
    <motion.div
      initial={{ opacity:0 }} animate={{ opacity:1 }}
      transition={{ duration:0.3 }}
      className="space-y-4"
    >
      {/* معلومات أساسية */}
      <div className="grid grid-cols-2 gap-3">
        <InfoRow label="الاسم"  value={data.name}  />
        <InfoRow label="النوع"  value={data.types} />
        <InfoRow label="الأصل"  value={data.parent?.name} />
        <InfoRow label="عام؟"   value={data.is_public ? "نعم" : "لا"} />
      </div>

      {/* UUID — يأخذ العرض الكامل */}
      <UuidRow value={data.uuid} onToast={onToast} />

      <div className="h-px bg-white/6" />

      {/* المجموعات */}
      <SectionRow icon={<Users size={12} />} title="المجموعات">
        <BadgeList
          items={data.groups ?? []}
          emptyText="لا توجد مجموعات"
          color="green"
        />
      </SectionRow>

      {/* الأبناء */}
      <SectionRow icon={<Link2 size={12} />} title="الأبناء">
        <BadgeList
          items={data.children ?? []}
          emptyText="لا يوجد أبناء"
          color="blue"
        />
      </SectionRow>

      {/* المكوّنات */}
      {!!data.components?.length && (
        <SectionRow icon={<Shield size={12} />} title="المكوّنات">
          <BadgeList
            items={data.components.map((c: any) => ({ id: c.id ?? c.name, name: c.name }))}
            emptyText="لا توجد مكوّنات"
            color="purple"
          />
        </SectionRow>
      )}
    </motion.div>
  );
}