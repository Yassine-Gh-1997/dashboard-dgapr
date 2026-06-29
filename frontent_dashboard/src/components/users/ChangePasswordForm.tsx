"use client";



import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Eye, EyeOff, Check } from "lucide-react";
import { ChangePasswordRequest } from "@/lib/api/types";

// ─────────────────────────────────────────────────────────────
// THEME
// ─────────────────────────────────────────────────────────────
const THEME = {
  input: "w-full px-4 py-2.5 rounded-xl text-sm text-white placeholder-white/35 bg-white/10 border border-white/15 outline-none focus:ring-2 focus:ring-green-400 focus:border-transparent transition",
  label: "block text-white/50 text-xs font-bold tracking-wider uppercase mb-1.5",
  alertOk: "p-3 mb-4 rounded-xl text-sm text-center text-green-300 bg-green-900/30 border border-green-500/25",
  alertErr:"p-3 mb-4 rounded-xl text-sm text-center text-red-300 bg-red-900/30 border border-red-500/25",
  btn: "w-full py-3 rounded-xl font-semibold text-white bg-green-500 hover:bg-green-600 transition-all shadow-lg",
  btnOff: "w-full py-3 rounded-xl font-semibold text-white bg-green-800/60 cursor-not-allowed",
} as const;

// ─────────────────────────────────────────────────────────────
// PasswordInput – حقل كلمة مرور مع زر إظهار/إخفاء
// مُعاد استخدامه من ProfilePage
// ─────────────────────────────────────────────────────────────
function PasswordInput({
  placeholder, value, onChange, required, minLength,
}: {
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  minLength?: number;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <motion.input
        whileFocus={{ scale: 1.01 }}
        type={visible ? "text" : "password"}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${THEME.input} pr-4 pl-10`}
        required={required}
        minLength={minLength}
      />
      {/* زر إظهار/إخفاء */}
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-green-300 transition-colors"
      >
        {visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
}


function PasswordStrengthBar({ password }: { password: string }) {
  if (!password) return null;

  // احسب النقاط (0 → 4)
  const score = [
    password.length >= 8,
    /[0-9]/.test(password),
    /[A-Z]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ].filter(Boolean).length;

  const levels = [
    { label: "ضعيفة", color: "bg-red-500" },
    { label: "متوسطة", color: "bg-yellow-500" },
    { label: "قوية", color: "bg-blue-400" },
    { label: "قوية جدًا", color: "bg-green-400" },
  ];
  const current = levels[score - 1] ?? levels[0];

  return (
    <div className="mt-1.5 space-y-1">
      <div className="flex gap-1">
        {levels.map((l, i) => (
          <div key={l.label}
               className={`h-1 flex-1 rounded-full transition-all duration-300 ${i < score ? current.color : "bg-white/15"}`} />
        ))}
      </div>
      <p className="text-xs text-white/35 text-left">{current.label}</p>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// ChangePasswordForm – المكوّن الرئيسي
// ─────────────────────────────────────────────────────────────
type Props = { onSubmit: (data: ChangePasswordRequest) => Promise<void> };
type MessageType = { type: "success" | "error"; text: string };

export default function ChangePasswordForm({ onSubmit }: Props) {

  // ── الحالة (نفس الأصل) ───────────────────────────────────────
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<MessageType | null>(null);

  // ── معالج الإرسال (نفس الأصل) ───────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // التحقق من تطابق كلمتي المرور
    if (newPassword !== confirmPassword) {
      setMessage({ type: "error", text: "كلمة المرور الجديدة وتأكيدها لا تتطابق." });
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      await onSubmit({ old_password: oldPassword, new_password: newPassword });
      setMessage({ type: "success", text: "تم تغيير كلمة المرور بنجاح!" });
      // إعادة تعيين الحقول بعد النجاح
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      setMessage({ type: "error", text: err?.message || "حدث خطأ أثناء تغيير كلمة المرور." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 " >

      {/* رسالة الحالة */}
      <AnimatePresence>
        {message && (
          <motion.p
            role="alert"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className={message.type === "success" ? THEME.alertOk : THEME.alertErr}
          >
            {message.text}
          </motion.p>
        )}
      </AnimatePresence>

      {/* كلمة المرور القديمة */}
      <div>
        <span className={THEME.label}>كلمة المرور القديمة</span>
        <PasswordInput
          placeholder="أدخل كلمة المرور الحالية"
          value={oldPassword}
          onChange={setOldPassword}
          required
        />
      </div>

      {/* كلمة المرور الجديدة + شريط القوة */}
      <div>
        <span className={THEME.label}>كلمة المرور الجديدة</span>
        <PasswordInput
          placeholder="أدخل كلمة المرور الجديدة"
          value={newPassword}
          onChange={setNewPassword}
          required
          minLength={6}
        />
        {/* شريط القوة يظهر فور الكتابة */}
        <PasswordStrengthBar password={newPassword} />
      </div>

      {/* تأكيد كلمة المرور + مؤشر التطابق */}
      <div>
        <span className={THEME.label}>تأكيد كلمة المرور</span>
        <PasswordInput
          placeholder="أعد كتابة كلمة المرور الجديدة"
          value={confirmPassword}
          onChange={setConfirmPassword}
          required
          minLength={6}
        />
        {/* مؤشر التطابق – يظهر فقط عند وجود نص في الحقلين */}
        {newPassword && confirmPassword && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className={`text-xs mt-1.5 flex items-center gap-1
              ${newPassword === confirmPassword ? "text-green-400" : "text-red-400"}`}
          >
            {newPassword === confirmPassword
              ? <><Check size={11} strokeWidth={3} /> كلمتا المرور متطابقتان</>
              : "كلمتا المرور غير متطابقتين"
            }
          </motion.p>
        )}
      </div>

      {/* زر الإرسال */}
      <motion.button
        whileHover={{ scale: loading ? 1 : 1.02 }}
        whileTap={{ scale: 0.97 }}
        type="submit"
        disabled={loading}
        className={loading ? THEME.btnOff : THEME.btn}
      >
        {loading ? "جارٍ التغيير..." : "تغيير كلمة المرور"}
      </motion.button>
    </form>
  );
}