import * as React from "react";

import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { Check, Eye, EyeOff } from "lucide-react";
import { useI18n } from "@/context/I18nContext";
import { GroupRead } from "@/lib/api/types";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground dark:bg-input/30 border-input h-9 w-full min-w-0 rounded-md border bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
        "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
        "aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
        className,
      )}
      {...props}
    />
  );
}
const THEME = {
  inputBg: "bg-white/10 text-white placeholder-gray-300",
  label: "text-white/40 text-xs font-bold tracking-wider uppercase",
  value: "text-white/85 text-sm font-medium mt-0.5",
  infoRow: "flex items-center gap-3 py-3 border-b border-white/8 last:border-0",
  iconBox:
    "w-8 h-8 rounded-lg bg-white/6 border border-white/10 flex items-center justify-center shrink-0 text-green-400",
  accentRing: "focus:ring-green-400",
  inputBase:
    "bg-white/10 text-white placeholder-gray-300 outline-none focus:ring-2 focus:ring-green-400",
  inputBorder: "border border-white/20",
  input:
    "w-full px-4 py-2.5 rounded-xl text-sm text-white placeholder-white/35 bg-white/10 border border-white/15 outline-none focus:ring-2 focus:ring-green-400 focus:border-transparent transition",
  // حقل القراءة فقط (عدد الاستعلامات)
  inputRO:
    "w-full px-4 py-2.5 rounded-xl text-sm text-white/35 bg-white/5 border border-white/8 outline-none cursor-not-allowed",
  select:
    "w-full px-4 py-2.5 rounded-xl text-sm text-white bg-white/10 border border-white/15 outline-none focus:ring-2 focus:ring-green-400 transition appearance-none",
} as const;
function FormInput({
  type,
  placeholder,
  value,
  onChange,
  dir,
  required,
}: {
  type: "email" | "password" | "text";
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  dir: "ltr" | "rtl";
  required?: boolean;
}) {
  return (
    <motion.input
      whileFocus={{ scale: 1.02 }}
      type={type}
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      dir={dir}
      required={required}
      className={`
        w-full p-3 rounded-lg outline-none transition
        ${THEME.inputBg} ${THEME.accentRing} focus:ring-2
        ${dir === "rtl" ? "text-right" : "text-left"}
      `}
    />
  );
}

function PasswordInput({
  placeholder,
  value,
  onChange,
  dir,
}: {
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  dir: "ltr" | "rtl";
}) {
  // حالة محلية للتبديل بين إظهار وإخفاء كلمة المرور
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <motion.input
        whileFocus={{ scale: 1.02 }}
        type={visible ? "text" : "password"}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        dir={dir}
        required
        className={`
          w-full p-3 rounded-lg transition
          ${THEME.inputBase} ${THEME.inputBorder}
          ${dir === "rtl" ? "text-right pr-10" : "text-left pl-3 pr-10"}
        `}
      />

      {/* زر إظهار/إخفاء كلمة المرور – يظهر على الجانب الأيمن دائمًا */}
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-green-300 transition-colors"
        aria-label={visible ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
      >
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

function PasswordStrengthBar({ password }: { password: string }) {
  // ── نقرأ دالة الترجمة من السياق ─────────────────────────
  // كل ما تتغير اللغة، تُعاد render المكوّن تلقائياً
  // وتظهر النصوص بالغة الجديدة
  const { translate } = useI18n();

  // ── حساب النقاط (0 → 4) ──────────────────────────────────
  // كل شرط يحقق = نقطة إضافية
  const score = [
    password.length >= 8, // الطول 8 أحرف على الأقل
    /[0-9]/.test(password), // يحتوي على رقم
    /[A-Z]/.test(password), // يحتوي على حرف كبير
    /[^A-Za-z0-9]/.test(password), // يحتوي على رمز (@، #، !...)
  ].filter(Boolean).length;

  // ── لا شيء يُعرض إذا لم يبدأ المستخدم الكتابة ───────────
  if (!password) return null;

  // ── تعريف المستويات الأربعة ───────────────────────────────
  // label: مفتاح الترجمة (يُمرَّر لـ translate)
  // color: لون الشريط المقابل للمستوى
  const levels = [
    { labelKey: "password.weak", color: "bg-red-500" },
    { labelKey: "password.medium", color: "bg-yellow-500" },
    { labelKey: "password.strong", color: "bg-blue-400" },
    { labelKey: "password.veryStrong", color: "bg-green-400" },
  ];

  // المستوى الحالي بناءً على النقاط
  // score=1 → levels[0] (ضعيفة)، score=4 → levels[3] (قوية جداً)
  const current = levels[score - 1] ?? levels[0];

  return (
    <div className="mt-1 space-y-1">
      {/* ── الأشرطة الأربعة ─────────────────────────────────
          كل شريط يُلوَّن بلون المستوى الحالي إذا كان index < score
          وإلا يبقى شفافاً (bg-white/20)                          */}
      <div className="flex gap-1">
        {levels.map((level, i) => (
          <div
            key={level.labelKey}
            className={`
              h-1 flex-1 rounded-full transition-all duration-300
              ${i < score ? current.color : "bg-white/20"}
            `}
          />
        ))}
      </div>

      {/* ── نص المستوى ──────────────────────────────────────
          translate(current.labelKey) يجيب بالنص حسب اللغة:
          عربي → "ضعيفة" | فرنسي → "Faible" | إنجليزي → "Weak" */}
      <p className="text-xs text-gray-400 text-right">
        {translate(current.labelKey)}
      </p>
    </div>
  );
}

function InfoRow({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className={THEME.infoRow}>
      <span className={THEME.iconBox}>{icon}</span>
      <div className="flex-1 min-w-0">
        <p className={THEME.label}>{label}</p>
        <div className={THEME.value}>{children}</div>
      </div>
    </div>
  );
}
function CustomCheckbox({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onChange}
      className="flex items-center gap-2 group cursor-pointer w-full text-right"
    >
      <span
        className={`w-5 h-5 rounded-md flex items-center justify-center border transition-all shrink-0
        ${
          checked
            ? "bg-green-500 border-green-400 shadow-[0_0_8px_rgba(74,222,128,0.35)]"
            : "bg-white/8 border-white/20 group-hover:border-green-400/50"
        }`}
      >
        {checked && <Check size={11} className="text-white" strokeWidth={3} />}
      </span>
      <span className="text-xs text-white/60 group-hover:text-white/85 transition-colors flex-1 leading-tight">
        {label}
      </span>
    </button>
  );
}
function GlassInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <motion.input
      whileFocus={{ scale: 1.01 }}
      {...(props as any)}
      // حقل readonly يأخذ className مختلفًا
      className={props.disabled ? THEME.inputRO : THEME.input}
    />
  );
}
function ToggleField({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div
      className="flex items-center justify-between px-4 py-3 rounded-xl
                    border border-white/10 bg-white/5"
    >
      <span className={THEME.label + " mb-0"}>{label}</span>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`relative w-10 h-5 rounded-full transition-colors duration-200
                    ${checked ? "bg-green-500/70" : "bg-white/15"}`}
      >
        <motion.span
          animate={{ x: checked ? 20 : 2 }}
          transition={{ type: "spring", stiffness: 500, damping: 30 }}
          className="absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-sm"
        />
      </button>
    </div>
  );
}
function GlassSelect({
  value,
  onChange,
  options,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { label: string; value: string }[];
  placeholder?: string;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={THEME.select}
    >
      {placeholder && (
        <option value="" disabled className="bg-green-950">
          {placeholder}
        </option>
      )}
      {options.map((o) => (
        <option
          key={o.value}
          value={o.value}
          className="bg-green-950 text-white"
        >
          {o.label}
        </option>
      ))}
    </select>
  );
}
function MultiSelect({
  groups,
  selected,
  onChange,
}: {
  groups: GroupRead[];
  selected: number[];
  onChange: (ids: number[]) => void;
}) {
  const [open, setOpen] = useState(false);

  const toggle = (id: number) => {
    onChange(
      selected.includes(id)
        ? selected.filter((x) => x !== id)
        : [...selected, id],
    );
  };

  const selectedNames = groups
    .filter((g) => selected.includes(g.id))
    .map((g) => g.name)
    .join("، ");

  return (
    <div className="relative">
      {/* زر الفتح */}
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className={`${THEME.input} text-right flex items-center justify-between`}
      >
        <span className={selectedNames ? "text-white/85" : "text-white/35"}>
          {selectedNames || "اختر المجموعات..."}
        </span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.2 }}
          className="text-white/30 text-xs ml-2"
        >
          ▼
        </motion.span>
      </button>

      {/* القائمة */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="absolute top-full mt-1 w-full z-50 rounded-xl overflow-hidden
                       border border-white/12 bg-black/80 backdrop-blur-2xl
                       shadow-[0_20px_50px_rgba(0,0,0,0.6)] max-h-48 overflow-y-auto"
          >
            {groups.length === 0 ? (
              <div className="px-4 py-3 text-white/30 text-xs">
                لا توجد مجموعات
              </div>
            ) : (
              groups.map((g) => (
                <label
                  key={g.id}
                  className="flex items-center gap-3 px-4 py-2.5 cursor-pointer
                           text-sm text-white/70 hover:bg-white/8 transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={selected.includes(g.id)}
                    onChange={() => toggle(g.id)}
                    className="accent-green-400 w-4 h-4"
                  />
                  {g.name}
                </label>
              ))
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
export {
  Input,
  FormInput,
  PasswordInput,
  PasswordStrengthBar,
  InfoRow,
  CustomCheckbox,
  GlassInput,
  ToggleField,
  GlassSelect,
  MultiSelect
};
