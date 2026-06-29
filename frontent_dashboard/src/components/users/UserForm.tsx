"use client";

import React, { useState, useEffect } from "react";
import { motion }                      from "framer-motion";
import Select                          from "react-select";
import { Check }                       from "lucide-react";
import { User, LanguageEnum, AccountTypeType } from "@/lib/api/types";
import { useGroups }                   from "@/hooks/useGroups";

// ─────────────────────────────────────────────────────────────
//  THEME – مصفوفة الأنماط والتصميم الزجاجي الأخضر
// ─────────────────────────────────────────────────────────────
const THEME = {
  label:  "block text-white/60 text-xs font-bold tracking-wider uppercase mb-1.5",
  input:  "w-full px-4 py-2.5 rounded-xl text-sm text-white placeholder-white/35 bg-white/10 border border-white/15 outline-none focus:ring-2 focus:ring-green-400 focus:border-transparent transition disabled:opacity-40 disabled:cursor-not-allowed disabled:bg-white/5",
  error:  "p-3 mb-4 rounded-xl text-sm text-center text-red-300 bg-red-900/30 border border-red-500/25",
  btn:    "w-full py-3 rounded-xl font-semibold text-white bg-green-500 hover:bg-green-600 transition-all shadow-lg",
  btnOff: "w-full py-3 rounded-xl font-semibold text-white bg-green-800/60 cursor-not-allowed",
} as const;

const selectStyles = {
  control: (b: any, s: any) => ({
    ...b,
    background:     "rgba(255,255,255,0.10)",
    border:         s.isFocused ? "1px solid rgba(74,222,128,0.6)" : "1px solid rgba(255,255,255,0.15)",
    borderRadius:   "0.75rem",
    boxShadow:      s.isFocused ? "0 0 0 2px rgba(74,222,128,0.2)" : "none",
    minHeight:      "2.75rem",
    cursor:         "pointer",
  }),
  menu:             (b: any) => ({ ...b, background: "rgba(5,46,22,0.97)", borderRadius: "0.75rem", border: "1px solid rgba(255,255,255,0.08)" }),
  option:           (b: any, s: any) => ({ ...b, background: s.isSelected ? "rgba(34,197,94,0.18)" : s.isFocused ? "rgba(255,255,255,0.05)" : "transparent", color: s.isSelected ? "rgb(134,239,172)" : "rgba(255,255,255,0.75)", cursor: "pointer", fontSize: "0.875rem" }),
  singleValue:      (b: any) => ({ ...b, color: "white" }),
  input:            (b: any) => ({ ...b, color: "white" }),
  placeholder:      (b: any) => ({ ...b, color: "rgba(255,255,255,0.30)", fontSize: "0.875rem" }),
  multiValue:       (b: any) => ({ ...b, background: "rgba(34,197,94,0.15)", border: "1px solid rgba(34,197,94,0.25)", borderRadius: "0.5rem" }),
  multiValueLabel:  (b: any) => ({ ...b, color: "rgb(134,239,172)", fontSize: "0.75rem" }),
  multiValueRemove: (b: any) => ({ ...b, color: "rgba(134,239,172,0.6)", ":hover": { background: "rgba(239,68,68,0.18)", color: "rgb(252,165,165)" } }),
  indicatorSeparator: () => ({ display: "none" }),
  dropdownIndicator:  (b: any) => ({ ...b, color: "rgba(255,255,255,0.30)" }),
  clearIndicator:     (b: any) => ({ ...b, color: "rgba(255,255,255,0.30)", cursor: "pointer" }),
};

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <span className={THEME.label}>{label}</span>
      {children}
    </div>
  );
}

function CustomCheckbox({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" onClick={() => onChange(!checked)} className="flex items-center gap-2.5 group cursor-pointer">
      <span className={`w-5 h-5 rounded-md flex items-center justify-center border transition-all shrink-0 ${checked ? "bg-green-500 border-green-400 shadow-[0_0_8px_rgba(74,222,128,0.35)]" : "bg-white/8 border-white/20 group-hover:border-green-400/50"}`}>
        {checked && <Check size={11} className="text-white" strokeWidth={3} />}
      </span>
      <span className="text-sm text-white/65 group-hover:text-white/90 transition-colors">{label}</span>
    </button>
  );
}

type Group = { id: number; name: string };

type Props = {
  initial?:      Partial<User> & { groups?: Group[] };
  onSubmit:      (payload: any) => Promise<void>;
  submitLabel?:  string;
  showPassword?: boolean;
};

export default function UserForm({ initial = {}, onSubmit, showPassword = false, submitLabel = "حفظ" }: Props) {
  const { data: groupsData } = useGroups({ skip: 0, limit: 100 });
  const allGroups = groupsData?.data ?? [];

  // ── المتغيرات الأساسية السابقة ──────────────────────────────
  const [full_name, setFullName] = useState(initial.full_name || "");
  const [email, setEmail] = useState(initial.email || "");
  const [language, setLanguage] = useState<LanguageEnum>(initial.language || "en");
  const [is_active, setIsActive] = useState(initial.is_active ?? true);
  const [is_superuser, setIsSuperuser] = useState(initial.is_superuser ?? false);
  const [password, setPassword] = useState("");
  const [selectedGroups, setSelectedGroups] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── 🌟 الحقول الثلاثة الجديدة المضافة هنا ────────────────────────
  const [dashboardPath, setDashboardPath] = useState(initial.dashboard_path || "");
  const [accountType, setAccountType] = useState<AccountTypeType>(initial.account_type || "central");
  const [etablisementId, setEtablisementId] = useState<string>(initial.etablisement_id ? String(initial.etablisement_id) : "");

  // مراقبة نوع الحساب: إذا تحول لـ "central"، يتم تفريغ حقل المعرف تلقائياً
  useEffect(() => {
    if (accountType !== "etablisment") {
      setEtablisementId("");
    }
  }, [accountType]);

  useEffect(() => {
    setSelectedGroups(initial.groups?.length ? initial.groups.map((g) => g.id) : []);
  }, [initial.groups]);

  const groupOptions = allGroups.map((g) => ({ value: g.id, label: g.name }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      // تجهيز الكائن الأساسي للإرسال
      const payload: any = {
        full_name,
        email,
        language,
        is_active,
        is_superuser,
        groups: selectedGroups,
        dashboard_path: dashboardPath.trim() || null, // حفظ فارغ كـ null
        account_type: accountType,
        // معالجة القيمة الرقمية لـ etablisement_id لتتوافق مع الـ Backend
        etablisement_id: accountType === "etablisment" && etablisementId ? parseInt(etablisementId, 10) : null
      };

      if (password.trim()) payload.password = password;
      
      await onSubmit(payload);
    } catch (err: any) {
      setError(err?.message || "حدث خطأ غير متوقع");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      {error && (
        <motion.p role="alert" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className={THEME.error}>
          {error}
        </motion.p>
      )}

      {/* الاسم الكامل والبريد */}
      <FormField label="الاسم الكامل">
        <motion.input whileFocus={{ scale: 1.01 }} value={full_name} onChange={(e) => setFullName(e.target.value)} placeholder="أدخل الاسم الكامل" className={THEME.input} required />
      </FormField>

      <FormField label="البريد الإلكتروني">
        <motion.input whileFocus={{ scale: 1.01 }} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="example@domain.com" className={THEME.input} required />
      </FormField>

      {showPassword && (
        <FormField label="كلمة المرور">
          <motion.input whileFocus={{ scale: 1.01 }} type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={initial.id ? "اترك فارغًا للإبقاء على القديمة" : "أدخل كلمة المرور"} className={THEME.input} minLength={6} required={!initial.id} />
        </FormField>
      )}

      {/* 🌟 حقل مسار لوحة التحكم الجديد */}
      <FormField label="مسار لوحة التحكم الافتراضي (Dashboard Path)">
        <motion.input whileFocus={{ scale: 1.01 }} type="text" value={dashboardPath} onChange={(e) => setDashboardPath(e.target.value)} placeholder="/dashboard/analytics" className={THEME.input} />
      </FormField>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* 🌟 حقل نوع الحساب الجديد */}
        <FormField label="نوع الحساب">
          <div className="relative">
            <select value={accountType} onChange={(e) => setAccountType(e.target.value as AccountTypeType)} className={`${THEME.input} appearance-none cursor-pointer pl-8`}>
              <option value="central" className="bg-green-950">الإدارة المركزية (Central)</option>
              <option value="etablisment" className="bg-green-950">المؤسسة (Etablisement)</option>
            </select>
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-white/35 pointer-events-none text-xs">▼</span>
          </div>
        </FormField>

        {/* 🌟 حقل معرف المؤسسة - يتفعل شرطياً برمجياً وبصرياً */}
        <FormField label="معرّف المؤسسة (Establishment ID)">
          <motion.input 
            whileFocus={accountType === "etablisment" ? { scale: 1.01 } : {}} 
            type="number" 
            value={etablisementId} 
            onChange={(e) => setEtablisementId(e.target.value)} 
            placeholder={accountType === "etablisment" ? "أدخل معرف المؤسسة" : "يُفعل فقط عند اختيار مؤسسة"} 
            className={THEME.input}
            disabled={accountType !== "etablisment"} // 👈 منطق التفعيل والتعطيل التلقائي
            required={accountType === "etablisment"}
          />
        </FormField>
      </div>

      <FormField label="اللغة">
        <div className="relative">
          <select value={language} onChange={(e) => setLanguage(e.target.value as LanguageEnum)} className={`${THEME.input} appearance-none cursor-pointer pl-8`}>
            <option value="ar" className="bg-green-950">العربية</option>
            <option value="fr" className="bg-green-950">Français</option>
            <option value="en" className="bg-green-950">English</option>
          </select>
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-white/35 pointer-events-none text-xs">▼</span>
        </div>
      </FormField>

      <div className="flex flex-wrap gap-6 py-1">
        <CustomCheckbox checked={is_active} onChange={setIsActive} label="حساب نشط" />
        <CustomCheckbox checked={is_superuser} onChange={setIsSuperuser} label="مشرف النظام" />
      </div>

      {allGroups.length > 0 && (
        <FormField label="المجموعات">
          <Select isMulti options={groupOptions} value={groupOptions.filter((o) => selectedGroups.includes(o.value))} onChange={(sel) => setSelectedGroups(sel ? sel.map((o) => o.value) : [])} styles={selectStyles} placeholder="اختر المجموعات..." noOptionsMessage={() => "لا توجد مجموعات"} />
        </FormField>
      )}

      <motion.button whileHover={{ scale: loading ? 1 : 1.02 }} whileTap={{ scale: 0.97 }} type="submit" disabled={loading} className={loading ? THEME.btnOff : THEME.btn}>
        {loading ? "جارٍ الحفظ..." : submitLabel}
      </motion.button>
    </form>
  );
}