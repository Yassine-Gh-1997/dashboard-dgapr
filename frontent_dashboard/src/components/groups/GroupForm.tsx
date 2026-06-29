"use client";

// ─────────────────────────────────────────────────────────────
//  GroupForm.tsx
//
//  إعادة تصميم نموذج المجموعة بنفس أسلوب باقي الصفحات
//  مع إزالة Ant Design Select واستبداله بـ MultiSelect مخصص
//
//  المنطق: بدون أي تغيير — نفس useEffect والـ handlers
//
//  المكوّنات الجديدة القابلة لإعادة الاستخدام:
//  ① FormField    — حاوية label + input (نفس NewDatabasePage)
//  ② GlassInput   — حقل نصي بالثيم الأخضر
//  ③ GlassTextarea — حقل نص متعدد الأسطر
//  ④ MultiSelect  — اختيار متعدد بـ checkboxes (نفس PermissionsPage)
//     → يقبل items: { id, label } لإعادة الاستخدام مع أي بيانات
// ─────────────────────────────────────────────────────────────

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence }    from "framer-motion";
import { ChevronDown, Save, Loader2 } from "lucide-react";

import { GroupCreate, GroupUpdate, Permission, Resource } from "@/lib/api/types";
import { listPermissions }                                from "@/lib/api/permissions";
import { fetchResources }                                 from "@/lib/api/resource";

// ─────────────────────────────────────────────────────────────
//  THEME — مرجع الألوان (نفس باقي الصفحات)
// ─────────────────────────────────────────────────────────────
const THEME = {
  label: "block text-white/50 text-[11px] font-bold tracking-wider uppercase mb-1.5",
  input:
    "w-full px-4 py-2.5 rounded-xl text-sm text-white placeholder-white/35 " +
    "bg-white/10 border border-white/15 outline-none " +
    "focus:ring-2 focus:ring-green-400 focus:border-transparent transition",
  btnPrimary:
    "w-full flex items-center justify-center gap-2 py-3 rounded-xl " +
    "bg-green-500 hover:bg-green-600 text-white font-semibold " +
    "shadow-lg transition-all duration-200 active:scale-95",
  btnDisabled:
    "w-full flex items-center justify-center gap-2 py-3 rounded-xl " +
    "bg-green-800/60 text-white font-semibold cursor-not-allowed",
} as const;

// ─────────────────────────────────────────────────────────────
//  ① FormField — نفس NewDatabasePage بالضبط
// ─────────────────────────────────────────────────────────────
function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <span className={THEME.label}>{label}</span>
      {children}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  ② GlassInput — نفس NewDatabasePage بالضبط
// ─────────────────────────────────────────────────────────────
function GlassInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <motion.input
      whileFocus={{ scale: 1.01 }}
      {...(props as any)}
      className={THEME.input}
    />
  );
}

// ─────────────────────────────────────────────────────────────
//  ③ GlassTextarea — نفس أسلوب GlassInput لكن textarea
//  مكوّن قابل لإعادة الاستخدام في أي نموذج يحتاج حقل نص طويل
// ─────────────────────────────────────────────────────────────
function GlassTextarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={`${THEME.input} resize-none`}
    />
  );
}

// ─────────────────────────────────────────────────────────────
//  ④ MultiSelect — اختيار متعدد قابل لإعادة الاستخدام
//
//  Props:
//  • items    : { id: number; label: string }[] — القائمة الكاملة
//  • selected : number[]                        — المحددات
//  • onChange : (ids: number[]) => void
//  • loading  : boolean                         — حالة التحميل
//  • placeholder: string
//
//  يعمل مع أي نوع من البيانات: صلاحيات، موارد، مجموعات...
//  بدل Ant Design <Select mode="multiple" />
// ─────────────────────────────────────────────────────────────
function MultiSelect({
  items, selected, onChange, loading, placeholder,
}: {
  items:       { id: number; label: string }[];
  selected:    number[];
  onChange:    (ids: number[]) => void;
  loading?:    boolean;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);

  // تبديل تحديد عنصر
  const toggle = (id: number) => {
    onChange(
      selected.includes(id)
        ? selected.filter((x) => x !== id)
        : [...selected, id]
    );
  };

  // النص المعروض في الزر
  const selectedLabels = items
    .filter((i) => selected.includes(i.id))
    .map((i) => i.label);

  const displayText = selectedLabels.length
    ? selectedLabels.slice(0, 2).join("، ") + (selectedLabels.length > 2 ? ` (+${selectedLabels.length - 2})` : "")
    : placeholder ?? "اختر...";

  return (
    <div className="relative">
      {/* زر الفتح */}
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className={`${THEME.input} flex items-center justify-between text-right`}
      >
        <span className={selectedLabels.length ? "text-white/85 truncate" : "text-white/35"}>
          {loading ? "جارٍ التحميل..." : displayText}
        </span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.2 }}
          className="text-white/30 shrink-0 ml-2"
        >
          <ChevronDown size={14} />
        </motion.span>
      </button>

      {/* القائمة المنسدلة */}
      <AnimatePresence>
        {open && !loading && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1,  y: 0  }}
            exit={{   opacity: 0,  y: -6  }}
            transition={{ duration: 0.15 }}
            className="absolute top-full mt-1 w-full z-50 rounded-xl overflow-hidden
                       border border-white/12 bg-black/85 backdrop-blur-2xl
                       shadow-[0_20px_50px_rgba(0,0,0,0.6)]
                       max-h-52 overflow-y-auto"
          >
            {items.length === 0 ? (
              <div className="px-4 py-3 text-white/30 text-xs">لا توجد عناصر</div>
            ) : items.map((item) => (
              <label
                key={item.id}
                className="flex items-center gap-3 px-4 py-2.5 cursor-pointer
                           text-sm text-white/70 hover:bg-white/8 transition-colors"
              >
                <input
                  type="checkbox"
                  checked={selected.includes(item.id)}
                  onChange={() => toggle(item.id)}
                  className="accent-green-400 w-4 h-4 shrink-0"
                />
                <span className="truncate">{item.label}</span>
              </label>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* pills المختارة */}
      {selectedLabels.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {items.filter((i) => selected.includes(i.id)).map((item) => (
            <span
              key={item.id}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full
                         bg-green-500/15 border border-green-500/25 text-green-300 text-[10px]"
            >
              {item.label}
              {/* زر إزالة */}
              <button
                type="button"
                onClick={() => toggle(item.id)}
                className="text-green-400/60 hover:text-red-300 transition-colors ml-0.5"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  Props الخارجية — بدون تغيير
// ─────────────────────────────────────────────────────────────
interface Props {
  id?:          number;
  initial?:     GroupUpdate;
  onSubmit:     (payload: GroupCreate | GroupUpdate, id?: number) => Promise<void>;
  submitLabel?: string;
}

// ─────────────────────────────────────────────────────────────
//  GroupForm — المكوّن الرئيسي
// ─────────────────────────────────────────────────────────────
export default function GroupForm({
  id,
  initial = {},
  onSubmit,
  submitLabel = "حفظ",
}: Props) {
  // ── حالة النموذج — نفس الأصل ────────────────────────────
  const [name,        setName]        = useState(initial.name        || "");
  const [description, setDescription] = useState(initial.description || "");
  const [permissions, setPermissions] = useState<number[]>(initial.permissions || []);
  const [resources,   setResources]   = useState<number[]>(initial.resources   || []);

  // ── البيانات المحمَّلة ───────────────────────────────────
  const [allPermissions, setAllPermissions] = useState<Permission[]>([]);
  const [allResources,   setAllResources]   = useState<Resource[]>([]);
  const [loadingPerms,   setLoadingPerms]   = useState(true);
  const [loadingRes,     setLoadingRes]     = useState(true);

  // ── حالة التقديم ─────────────────────────────────────────
  const [loading, setLoading] = useState(false);

  // ── جلب البيانات — نفس الأصل ────────────────────────────
  useEffect(() => {
    listPermissions()
      .then((res) => setAllPermissions(
        Array.isArray((res as any).data) ? (res as any).data : []
      ))
      .catch(() => setAllPermissions([]))
      .finally(() => setLoadingPerms(false));

    fetchResources({ skip: 0, limit: 1000 })
      .then((res) => setAllResources(Array.isArray(res) ? res : []))
      .catch(() => setAllResources([]))
      .finally(() => setLoadingRes(false));
  }, []);

  // ── معالج التقديم — نفس الأصل ───────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit({ name, description, permissions, resources }, id);
    } finally {
      setLoading(false);
    }
  };

  // تحويل البيانات لشكل { id, label } الذي يفهمه MultiSelect
  const permissionItems = allPermissions.map((p) => ({ id: p.id, label: p.name }));
  const resourceItems   = allResources.map((r)   => ({ id: r.id, label: r.name }));

  return (
    <motion.form
      onSubmit={handleSubmit}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1,  y: 0  }}
      transition={{ duration: 0.6 }}
      className="space-y-5 w-full"
    >
      {/* ① الاسم */}
      <FormField label="اسم المجموعة">
        <GlassInput
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="مثال: المشرفون"
          required
        />
      </FormField>

      {/* الوصف */}
      <FormField label="الوصف">
        <GlassTextarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="وصف مختصر للمجموعة..."
          rows={3}
        />
      </FormField>

      {/* ④ الصلاحيات */}
      <FormField label="الصلاحيات">
        <MultiSelect
          items={permissionItems}
          selected={permissions}
          onChange={setPermissions}
          loading={loadingPerms}
          placeholder="اختر الصلاحيات..."
        />
      </FormField>

      {/* ④ الموارد */}
      <FormField label="الموارد">
        <MultiSelect
          items={resourceItems}
          selected={resources}
          onChange={setResources}
          loading={loadingRes}
          placeholder="اختر الموارد..."
        />
      </FormField>

      {/* زر الحفظ */}
      <motion.button
        whileHover={{ scale: loading ? 1 : 1.02 }}
        whileTap={{ scale: 0.97 }}
        type="submit"
        disabled={loading}
        className={loading ? THEME.btnDisabled : THEME.btnPrimary}
      >
        {loading ? (
          <>
            <Loader2 size={16} className="animate-spin" />
            جارٍ الحفظ...
          </>
        ) : (
          <>
            <Save size={16} />
            {submitLabel}
          </>
        )}
      </motion.button>
    </motion.form>
  );
}