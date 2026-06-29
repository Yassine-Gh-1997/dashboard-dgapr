"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BookOpen, X } from "lucide-react";

import ResourcesTable from "@/components/resources/ResourcesTable";
import ResourceDetail from "@/components/resources/ResourceDetail";
import { Resource } from "@/lib/api/types";
import { FixedBackground, FloatingOrb } from "@/components/ui/floatingOrb";
import { CustomPageHeader } from "@/components/ui/headings";
import { Toast } from "@/components/ui/toast"; // 👈 استيراد الـ Toast
import { useRouter } from "next/navigation";

// DetailPanel — لوحة تفاصيل جانبية قابلة لإعادة الاستخدام
function DetailPanel({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{ duration: 0.3 }}
      className="w-full lg:w-80 xl:w-96 shrink-0
                 bg-white/10 backdrop-blur-xl border border-white/20
                 rounded-2xl shadow-2xl overflow-hidden"
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
        <span className="text-white/55 text-xs font-bold tracking-wider uppercase">
          {title}
        </span>
        <button
          onClick={onClose}
          className="w-7 h-7 flex items-center justify-center rounded-lg
                     bg-white/5 hover:bg-red-500/15 text-white/30 hover:text-red-300
                     border border-transparent hover:border-red-500/20 transition-all"
        >
          <X size={13} />
        </button>
      </div>
      <div className="p-4 overflow-y-auto max-h-[70vh]">{children}</div>
    </motion.div>
  );
}

export default function ResourcesPage() {
  const [selectedResource, setSelectedResource] = useState<Resource | null>(
    null,
  );
  const router = useRouter();

  // ── حالة الـ Toast + الدالة المساعدة ───────────────────────────────
  const [toast, setToast] = useState<{
    msg: string;
    type: "success" | "error";
  } | null>(null);

  const showToast = (msg: string, type: "success" | "error") =>
    setToast({ msg, type });

  return (
    <>
      <FixedBackground />

      {/* ── عرض رسائل الـ Toast ── */}
      <AnimatePresence>
        {toast && (
          <Toast
            msg={toast.msg}
            type={toast.type}
            onDone={() => setToast(null)}
          />
        )}
      </AnimatePresence>

      <div
        dir="rtl"
        className="relative z-10 min-h-screen flex flex-col
                                w-full px-4 sm:px-6 lg:px-10 py-10 space-y-6"
      >
        {/* ── زر العودة — في نفس تدفق الصفحة فوق العنوان ── */}
        <div className="flex justify-start">
          <button
            onClick={() => router.back()}
            className="group flex items-center gap-2"
          >
            <div
              className="flex h-9 w-9 items-center justify-center rounded-full
                          border border-green-600/30 bg-white/5 backdrop-blur-sm
                          transition-all group-hover:border-green-400/60 group-hover:bg-green-900/40"
            >
              <svg
                className="h-4 w-4 text-green-400"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <span className="text-sm font-medium text-green-400/70 group-hover:text-green-300 transition-colors">
              العودة
            </span>
          </button>
        </div>

        {/* عنوان الصفحة */}
        <CustomPageHeader title={"الموارد"} icon={BookOpen} />

        {/* الجدول + التفاصيل */}
        <div className="flex flex-col lg:flex-row gap-5 w-full flex-1">
          {/* جدول الموارد */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="flex-1 bg-white/10 backdrop-blur-xl border border-white/20
                       rounded-2xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3 border-b border-white/10">
              <p className="text-white/35 text-xs font-medium">قائمة الموارد</p>
            </div>
            <div className="p-4">
              {/* 👇 تمرير showToast للجدول */}
              <ResourcesTable
                onSelect={setSelectedResource}
                onToast={showToast}
              />
            </div>
          </motion.div>

          {/* لوحة التفاصيل */}
          <AnimatePresence>
            {selectedResource && (
              <DetailPanel
                title="تفاصيل المورد"
                onClose={() => setSelectedResource(null)}
              >
                {/* 👇 تمرير showToast للتفاصيل */}
                <ResourceDetail
                  resourceId={selectedResource.id}
                  onToast={showToast}
                />
              </DetailPanel>
            )}
          </AnimatePresence>
        </div>
      </div>
    </>
  );
}