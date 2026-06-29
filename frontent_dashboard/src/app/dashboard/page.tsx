"use client";

import { motion } from "framer-motion";
import { BarChart3, Users, Settings, TrendingUp } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useI18n } from "@/context/I18nContext";

// ================= DashboardHeader =================
function DashboardHeader() {
  const { translate } = useI18n();

  return (
    <motion.h1
      initial={{ opacity: 0, y: -40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 1, ease: "easeOut" }}
      className="font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300 text-center mb-12"
      style={{
        fontFamily: "'Times New Roman', Times, serif",
        fontSize: "clamp(1.5rem, 3vw, 2.5rem)",
        lineHeight: 1.3,
      }}
    >
      {translate("dashboard.title")}
    </motion.h1>
  );
}

// ================= DashboardHome =================
export default function DashboardHome() {
  const { translate, locale } = useI18n();
  const dir = locale === "ar" ? "rtl" : "ltr";

  return (
    <div className={`w-full max-w-6xl mx-auto px-6 py-12 ${dir}`}>
     
    </div>
  );
}
