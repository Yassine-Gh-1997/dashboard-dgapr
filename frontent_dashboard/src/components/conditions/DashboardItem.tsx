"use client";

import React from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { Users } from "lucide-react";

interface DashboardItemProps {
  label: string;
  value: number;
  category: string;
  maxValue?: number;
  icon?: React.ReactNode;
}

const getHSLColor = (label: string, category: string, value: number, maxValue = 200) => {
  // 🟥🟧🟩 ألوان نسبة الاكتظاظ
  if (label.includes("نسبة") || label.includes("الاكتظاظ") || label.includes("الإكتضاض")) {
    if (value > 1) return "hsl(0, 80%, 70%)"; // 🔴 أحمر
    if (value <=1 && value >=0) return "hsl(30, 80%, 70%)"; // 🟠 برتقالي
    return "hsl(120, 60%, 75%)"; // 🟢 أخضر
  }

  // ⚠️ بطاقات التحذيرات
  if (category === "التحذيرات" && value > 0) {
    return "linear-gradient(90deg, hsl(0, 85%, 70%), hsl(0, 85%, 50%))";
  }

  // 🎨 باقي الحالات
  const ratio = Math.min(value / maxValue, 1);
  const hue = 120;
  const lightness = 85 - ratio * 25;
  return `hsl(${hue}, 85%, ${lightness}%)`;
};


export const DashboardItem: React.FC<DashboardItemProps> = ({
  label,
  value,
  category,
  maxValue = 200,
  icon,
}) => {
  const router = useRouter();

  // ✅ تحديد إذا كان المؤشر خاص بنسبة مئوية (مثل نسبة الإكتظاظ)
  const isPercentage =
    label.includes("نسبة") || label.includes("الاكتظاظ") || label.includes("الإكتضاض");

  // ✅ تنسيق القيمة تلقائيًا
  const formattedValue = isPercentage
    ? `${value.toFixed(2)}%`
    : value.toLocaleString("fr-FR");

  return (
    <motion.div
      className={`flex items-center justify-between p-2 rounded-xl shadow-md cursor-pointer relative overflow-hidden ${
        category === "التحذيرات" && value > 0
          ? "border-2 border-red-600 animate-pulse"
          : ""
      }`}
      style={{ background: getHSLColor(label, category, value, maxValue) }}
      whileHover={{
        scale: 1.05,
        boxShadow: "0 0 25px rgba(255,255,255,0.5), 0 8px 20px rgba(0,0,0,0.2)",
      }}
      onClick={() =>
        category === "التحذيرات" && value > 0
          ? router.push(`/alerts/${encodeURIComponent(label)}`)
          : undefined
      }
    >
      <motion.div className="flex items-center gap-1" whileHover={{ x: 3 }}>
        {icon || <Users className="w-5 h-5 text-gray-700" />}
        <span className="text-xs font-semibold text-gray-900">{label}</span>
      </motion.div>

      {/* ✅ عرض القيمة مع النسبة إن وجدت */}
      <span className="text-sm font-bold text-gray-900">{formattedValue}</span>

      <motion.div
        className="absolute inset-0 rounded-xl bg-white/20 opacity-0 pointer-events-none"
        whileHover={{ opacity: 1 }}
        transition={{ duration: 0.2 }}
      />
    </motion.div>
  );
};
