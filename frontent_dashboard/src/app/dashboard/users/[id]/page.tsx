"use client";

import { useState, useEffect, use } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { User, Mail, Globe, ShieldCheck, Users } from "lucide-react";
import { Check } from "lucide-react";
import LanguageSelector from "@/components/LanguageSelector";
import { useUser, useChangePassword } from "@/hooks/useUsers";
import ChangePasswordForm from "@/components/users/ChangePasswordForm";
import { FixedBackground, FloatingOrb } from "@/components/ui/floatingOrb";
import { SectionTitle, UserAvatar } from "@/components/ui/headings";
import { CustomCheckbox, InfoRow } from "@/components/ui/input";
import { Toast } from "@/components/ui/toast"; // 👈 جديد

const THEME = {
  card: "bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl",
  label: "text-white/40 text-xs font-bold tracking-wider uppercase",
  value: "text-white/85 text-sm font-medium mt-0.5",
  infoRow: "flex items-center gap-3 py-3 border-b border-white/8 last:border-0",
  iconBox:
    "w-8 h-8 rounded-lg bg-white/6 border border-white/10 flex items-center justify-center shrink-0 text-green-400",
  badgeOn:
    "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-green-500/15 border border-green-500/20 text-green-300",
  badgeOff:
    "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-500/15 border border-red-500/20 text-red-300",
  spinner: "border-green-400 border-t-transparent",
  divider:
    "h-px bg-gradient-to-r from-transparent via-white/10 to-transparent my-5",
} as const;

type GroupType = { id: number; name: string };

export default function UserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const id = Number(resolvedParams.id);

  const { data: user, isLoading } = useUser(id);
  const changePass = useChangePassword();

  const [allGroups, setAllGroups] = useState<GroupType[]>([]);
  const [selectedGroups, setSelectedGroups] = useState<number[]>([]);

  // 👇 حالة التوست
  const [toast, setToast] = useState<{
    msg: string;
    type: "success" | "error";
  } | null>(null);
  const showToast = (msg: string, type: "success" | "error") =>
    setToast({ msg, type });

  // جلب المجموعات
  useEffect(() => {
    async function fetchGroups() {
      try {
        const res = await fetch("/api/groups");
        const data = await res.json();
        setAllGroups(data);
      } catch (err: any) {
        showToast(err?.message || "تعذّر تحميل المجموعات", "error"); // 👈
      }
    }
    fetchGroups();
  }, []);

  // مزامنة المجموعات
  useEffect(() => {
    if (user?.groups) setSelectedGroups(user.groups.map((g: any) => g.id));
  }, [user]);

  // تبديل مجموعة
  const toggleGroup = (groupId: number) =>
    setSelectedGroups((prev) =>
      prev.includes(groupId)
        ? prev.filter((x) => x !== groupId)
        : [...prev, groupId],
    );

  // تغيير كلمة المرور
  const onChangePass = async (d: any) => {
    try {
      await changePass.mutateAsync({ userId: id, data: d });
      showToast("تم تغيير كلمة المرور بنجاح", "success"); // 👈
    } catch (err: any) {
      showToast(err?.message || "حدث خطأ أثناء تغيير كلمة المرور", "error"); // 👈
      throw err; // إعادة الرمي حتى يعرف ChangePasswordForm بالفشل
    }
  };

  // طبقة التوست (تُعرض في كل الحالات)
  const ToastLayer = (
    <AnimatePresence>
      {toast && (
        <Toast msg={toast.msg} type={toast.type} onDone={() => setToast(null)} />
      )}
    </AnimatePresence>
  );

  // ── شاشة التحميل ──
  if (isLoading || !user) {
    return (
      <>
        <FixedBackground />
        {ToastLayer}
        <div className="relative z-10 min-h-screen flex items-center justify-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
            className={`w-10 h-10 rounded-full border-4 ${THEME.spinner}`}
          />
        </div>
      </>
    );
  }

  const dir = user.language === "ar" ? "rtl" : "ltr";

  return (
    <>
      <FixedBackground />
      {ToastLayer}

      <div
        dir={dir}
        className="relative z-10 min-h-screen flex flex-col items-center justify-center px-4 py-12 gap-5"
      >
        {/* بطاقة ① – معلومات المستخدم */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: "easeOut" }}
          className={`${THEME.card} w-full max-w-xl p-6`}
        >
          <div className="flex items-center gap-4 mb-5">
            <UserAvatar name={user.full_name} />
            <div className="flex-1 min-w-0">
              <h1
                className="text-white font-extrabold text-xl leading-tight truncate"
                style={{ fontFamily: "'Times New Roman', Times, serif" }}
              >
                {user.full_name}
              </h1>
              <p className="text-white/40 text-xs font-mono mt-0.5 truncate">
                {user.email}
              </p>
            </div>
            <span className={user.is_active ? THEME.badgeOn : THEME.badgeOff}>
              <span
                className={`w-1.5 h-1.5 rounded-full ${user.is_active ? "bg-green-400" : "bg-red-400"}`}
              />
              {user.is_active ? "نشط" : "غير نشط"}
            </span>
          </div>

          <div className={THEME.divider} />

          <InfoRow icon={<Mail size={15} />} label="البريد الإلكتروني">
            <span className="font-mono text-xs">{user.email}</span>
          </InfoRow>

          <InfoRow icon={<Globe size={15} />} label="اللغة">
            <span className="uppercase font-bold text-xs tracking-wider">
              {user.language}
            </span>
          </InfoRow>

          <InfoRow icon={<ShieldCheck size={15} />} label="صلاحيات المشرف">
            {user.is_superuser ? (
              <span className={THEME.badgeOn}>
                <Check size={10} strokeWidth={3} /> مشرف
              </span>
            ) : (
              <span className="text-white/35 text-xs">مستخدم عادي</span>
            )}
          </InfoRow>

          {/* المجموعات */}
          {allGroups.length > 0 && (
            <div className="pt-4">
              <div className="flex items-center gap-2 mb-3">
                <Users size={14} className="text-green-400" />
                <span className={THEME.label}>المجموعات</span>
              </div>
              <div
                className="grid grid-cols-2 gap-2 max-h-44 overflow-y-auto
                              scrollbar-thin scrollbar-track-transparent scrollbar-thumb-white/10 pr-1"
              >
                {allGroups.map((g) => (
                  <CustomCheckbox
                    key={g.id}
                    checked={selectedGroups.includes(g.id)}
                    onChange={() => toggleGroup(g.id)}
                    label={g.name}
                  />
                ))}
              </div>
            </div>
          )}
        </motion.div>

        {/* بطاقة ② – تغيير كلمة المرور */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.1, ease: "easeOut" }}
          className={`${THEME.card} w-full max-w-xl p-6`}
        >
          <SectionTitle
            icon={<ShieldCheck size={20} />}
            title="تغيير كلمة المرور"
          />

          <ChangePasswordForm onSubmit={onChangePass} />
        </motion.div>
      </div>
    </>
  );
}