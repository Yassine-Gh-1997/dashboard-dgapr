"use client";
import { useState }      from "react";
import { useRouter }     from "next/navigation";
import { motion }        from "framer-motion";
import { ShieldCheck, Eye, EyeOff } from "lucide-react";
import { useI18n }       from "@/context/I18nContext";
import LanguageSelector  from "@/components/LanguageSelector";
import { useProtectedRoute }           from "@/hooks/useProtectedRoute";
import { useAuth }                     from "@/context/AuthContext";
import { resetPasswordFirstLogin }     from "@/lib/api/auth";
import { ChangePasswordRequest }       from "@/lib/api/types";
import { FixedBackground }             from "@/components/ui/floatingOrb";


type StatusMessage = { type: "success" | "error"; text: React.ReactNode };


const THEME = {
  cardBg:       "bg-white/10 backdrop-blur-xl border border-white/20",
  inputBase:    "bg-white/10 text-white placeholder-gray-300 outline-none focus:ring-2 focus:ring-green-400",
  inputBorder:  "border border-white/20",
  btn:          "bg-green-500 hover:bg-green-600",
  btnDisabled:  "bg-green-800 opacity-60 cursor-not-allowed",
  successBg:    "bg-green-900/40 border border-green-500/30 text-green-300",
  errorBg:      "bg-red-900/40  border border-red-500/30  text-red-300",
} as const;


function LogoBanner({ logoSrc }: { logoSrc: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className="flex justify-center mb-6"
    >
      <img
        src={logoSrc}
        alt="Logo DGAPR"
        className="w-24 h-24 md:w-28 md:h-28 object-contain"
      />
    </motion.div>
  );
}

function PageHeading() {
  const { translate } = useI18n();
  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.1, ease: "easeOut" }}
      className="text-center mb-6"
    >
      <h2
        className="text-white text-xl sm:text-2xl font-semibold mb-2"
        style={{ fontFamily: "'Times New Roman', Times, serif" }}
      >
        {translate("firstLoginChangePassword.title")}
      </h2>
      <p className="text-green-300 text-base sm:text-lg font-medium">
        {translate("firstLoginChangePassword.subtitle")}
      </p>
    </motion.div>
  );
}

function PasswordInput({
  placeholder,
  value,
  onChange,
  dir,
}: {
  placeholder: string;
  value:       string;
  onChange:    (v: string) => void;
  dir:         "ltr" | "rtl";
}) {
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


function StatusAlert({ message }: { message: StatusMessage | null }) {
  if (!message) return null;

  return (
    <motion.div
      role="alert"
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      className={`
        mb-4 p-3 rounded-xl text-sm font-medium text-center
        ${message.type === "success" ? THEME.successBg : THEME.errorBg}
      `}
    >
      {message.text}
    </motion.div>
  );
}


function SubmitButton({ label, loading }: { label: string; loading: boolean }) {
  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      whileHover={{ scale: loading ? 1 : 1.02 }}
      type="submit"
      disabled={loading}
      className={`
        w-full p-3 rounded-lg font-semibold text-white transition
        flex items-center justify-center gap-2
        ${loading ? THEME.btnDisabled : THEME.btn}
      `}
    >
      <ShieldCheck size={18} />
      {label}
    </motion.button>
  );
}


function PasswordStrengthBar({ password }: { password: string }) {
  const score = [
    password.length >= 8,
    /[0-9]/.test(password),
    /[A-Z]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ].filter(Boolean).length;

  if (!password) return null;

  const levels = [
    { label: "ضعيفة",    color: "bg-red-500"    },
    { label: "متوسطة",   color: "bg-yellow-500" },
    { label: "قوية",     color: "bg-blue-400"   },
    { label: "قوية جدًا", color: "bg-green-400"  },
  ];

  const current = levels[score - 1] ?? levels[0];

  return (
    <div className="mt-1 space-y-1">
      <div className="flex gap-1">
        {levels.map((l, i) => (
          <div
            key={l.label}
            className={`h-1 flex-1 rounded-full transition-all duration-300 ${
              i < score ? current.color : "bg-white/20"
            }`}
          />
        ))}
      </div>
      <p className="text-xs text-gray-400 text-right">{current.label}</p>
    </div>
  );
}


// ─────────────────────────────────────────────────────────────
//  ProfilePage – المكوّن الرئيسي (default export)
// ─────────────────────────────────────────────────────────────
export default function ProfilePage() {
  const router = useRouter();
  const { translate, getBackendMessage, locale } = useI18n();

  // التحقق من المستخدم المحمي – يُعيد loading وuser
  const { user, loading } = useProtectedRoute();

  // ╔══════════════════════════════════════════════════════════════╗
  // ║                   🔧 CHANGE #1 – useAuth                   ║
  // ║                                                              ║
  // ║  استيراد logout من AuthContext لمسح الجلسة بالكامل بعد     ║
  // ║  تغيير كلمة المرور، بدلاً من الاعتماد على router.push      ║
  // ║  وحده الذي كان يترك user محدَّثاً في الـ Context            ║
  // ╚══════════════════════════════════════════════════════════════╝
  const { logout } = useAuth();

  // ── حالة النموذج ─────────────────────────────────────────
  const [oldPassword,     setOldPassword]     = useState("");
  const [newPassword,     setNewPassword]     = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message,         setMessage]         = useState<StatusMessage | null>(null);
  const [submitLoading,   setSubmitLoading]   = useState(false);

  // ╔══════════════════════════════════════════════════════════════╗
  // ║                   🔧 CHANGE #2 – redirecting state         ║
  // ║                                                              ║
  // ║  حالة جديدة تُشير إلى أن العملية نجحت والتوجيه جارٍ.      ║
  // ║  بدونها: بعد نجاح resetPasswordFirstLogin، يُحدَّث          ║
  // ║  must_change_password → false في AuthContext، فتنتقل       ║
  // ║  الصفحة فوراً لعرض شاشة "النجاح الكبيرة" لجزء من ثانية    ║
  // ║  قبل أن يكتمل router.push("/login")، مما يسبب الوميض.     ║
  // ║                                                              ║
  // ║  الحل: نرفع redirecting=true عند النجاح، فيُعرض Spinner    ║
  // ║  بدلاً من الشاشة الكبيرة ريثما يكتمل التوجيه.             ║
  // ╚══════════════════════════════════════════════════════════════╝
  const [redirecting, setRedirecting] = useState(false);

  // اتجاه النص حسب اللغة
  const dir: "ltr" | "rtl" = locale === "ar" ? "rtl" : "ltr";

  // ── معالج الإرسال ─────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (newPassword !== confirmPassword) {
      setMessage({ type: "error", text: getBackendMessage("PASSWORD_MISMATCH") });
      return;
    }
    if (!user) return;

    setSubmitLoading(true);
    setMessage(null);

    const payload: ChangePasswordRequest = {
      old_password: oldPassword,
      new_password: newPassword,
    };

    try {
      await resetPasswordFirstLogin(payload);

      // ╔════════════════════════════════════════════════════════════╗
      // ║               🔧 CHANGE #3 – redirecting flag            ║
      // ║                                                            ║
      // ║  نرفع redirecting=true فوراً بعد نجاح العملية.           ║
      // ║  هذا يمنع الشرط أسفله (!user.must_change_password)       ║
      // ║  من عرض شاشة النجاح الكبيرة في الفترة الفاصلة بين       ║
      // ║  تحديث AuthContext وإتمام router.push.                   ║
      // ╚════════════════════════════════════════════════════════════╝
      setRedirecting(true);

      setMessage({ type: "success", text: getBackendMessage("PASSWORD_CHANGE_SUCCESS") });
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");

      // ╔════════════════════════════════════════════════════════════╗
      // ║               🔧 CHANGE #4 – logout قبل التوجيه         ║
      // ║                                                            ║
      // ║  بدلاً من router.push مباشرة، نستدعي logout() أولاً.    ║
      // ║  هذا يمسح:                                                ║
      // ║    • access_token من الكوكيز                              ║
      // ║    • auth_user من localStorage                            ║
      // ║    • user من AuthContext → null                           ║
      // ║                                                            ║
      // ║  النتيجة: عند عودة المستخدم لصفحة /login وتسجيل دخوله  ║
      // ║  مجدداً، يبدأ AuthContext من صفحة بيضاء تماماً،          ║
      // ║  فلا يحدث أي توجيه غير مقصود من useEffect في LoginPage. ║
      // ╚════════════════════════════════════════════════════════════╝
      await logout();

      router.push("/login");
    } catch (err: any) {
      // ╔════════════════════════════════════════════════════════════╗
      // ║               🔧 CHANGE #5 – reset redirecting on error  ║
      // ║                                                            ║
      // ║  إذا فشل الطلب، نُعيد redirecting إلى false حتى         ║
      // ║  يتمكن المستخدم من المحاولة مجدداً دون أن يُعرض          ║
      // ║  Spinner بشكل دائم.                                       ║
      // ╚════════════════════════════════════════════════════════════╝
      setRedirecting(false);

      const backendKey = err?.response?.data?.detail || "PASSWORD_CHANGE_ERROR";
      setMessage({ type: "error", text: getBackendMessage(backendKey) });
    } finally {
      setSubmitLoading(false);
    }
  };

  // ── حالة التحميل الأولية ─────────────────────────────────
  if (loading || !user) {
    return (
      <>
        <FixedBackground />
        <div className="relative z-10 min-h-screen flex items-center justify-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
            className="w-10 h-10 rounded-full border-4 border-green-400 border-t-transparent"
          />
        </div>
      </>
    );
  }

  // ╔══════════════════════════════════════════════════════════════╗
  // ║           🔧 CHANGE #6 – إضافة شرط redirecting            ║
  // ║                                                              ║
  // ║  المشكلة الأصلية: هذا الشرط كان يُطلق شاشة "النجاح        ║
  // ║  الكبيرة" مباشرة بعد نجاح العملية لأن AuthContext         ║
  // ║  يُحدِّث must_change_password → false قبل اكتمال           ║
  // ║  router.push، فيرى React الشرط محققاً ويُبدّل العرض.       ║
  // ║                                                              ║
  // ║  الحل: أضفنا && !redirecting للشرط، فإذا كان التوجيه      ║
  // ║  جارياً نعرض Spinner بدلاً من شاشة النجاح المربكة.         ║
  // ╚══════════════════════════════════════════════════════════════╝
  if (!user.must_change_password && !redirecting) {
    return (
      <>
        <FixedBackground />
        <div dir={dir} className="relative z-10 min-h-screen flex items-center justify-center">
          <LanguageSelector />
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className={`w-full max-w-md mx-4 p-8 rounded-2xl shadow-2xl text-center ${THEME.cardBg}`}
          >
            <LogoBanner logoSrc="/images/logo_dgapr.png" />
            <div className="flex justify-center mb-4">
              <ShieldCheck className="w-16 h-16 text-green-400" />
            </div>
            <h2 className="text-white text-xl font-semibold mb-2">
              {translate("loginPage.dashboard_title")}
            </h2>
            <p className="text-green-300 text-sm">
              {getBackendMessage("PASSWORD_CHANGE_SUCCESS")}
            </p>
          </motion.div>
        </div>
      </>
    );
  }

  // ╔══════════════════════════════════════════════════════════════╗
  // ║           🔧 CHANGE #7 – Spinner أثناء إعادة التوجيه      ║
  // ║                                                              ║
  // ║  بعد نجاح العملية ورفع redirecting=true، نعرض Spinner      ║
  // ║  بسيط ريثما يكتمل logout() ثم router.push("/login").       ║
  // ║  هذا يُلغي أي وميض أو انتقال مفاجئ بين الشاشات.           ║
  // ╚══════════════════════════════════════════════════════════════╝
  if (redirecting) {
    return (
      <>
        <FixedBackground />
        <div className="relative z-10 min-h-screen flex items-center justify-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
            className="w-10 h-10 rounded-full border-4 border-green-400 border-t-transparent"
          />
        </div>
      </>
    );
  }

  // ── العرض الرئيسي: نموذج تغيير كلمة المرور ──────────────
  return (
    <>
      <FixedBackground />

      <div
        dir={dir}
        className="relative z-10 min-h-screen flex items-center justify-center"
      >
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15, ease: "easeOut" }}
          className={`
            w-full max-w-md mx-4 my-8
            p-8 rounded-2xl shadow-2xl
            ${THEME.cardBg}
          `}
        >
          <LogoBanner logoSrc="/images/logo_dgapr.png" />
          <PageHeading />
          <StatusAlert message={message} />

          <form onSubmit={handleSubmit} className="space-y-4">
            <PasswordInput
              placeholder={translate("firstLoginChangePassword.oldPassword")}
              value={oldPassword}
              onChange={setOldPassword}
              dir={dir}
            />

            <div>
              <PasswordInput
                placeholder={translate("firstLoginChangePassword.newPassword")}
                value={newPassword}
                onChange={setNewPassword}
                dir={dir}
              />
              <PasswordStrengthBar password={newPassword} />
            </div>

            <PasswordInput
              placeholder={translate("firstLoginChangePassword.confirmPassword")}
              value={confirmPassword}
              onChange={setConfirmPassword}
              dir={dir}
            />

            <SubmitButton
              label={translate("firstLoginChangePassword.submit")}
              loading={submitLoading}
            />
          </form>
        </motion.div>
      </div>
    </>
  );
}