import { useI18n } from "@/context/I18nContext";
import { motion } from "framer-motion";
import { Database, LucideIcon, X } from "lucide-react";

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
        {translate("loginPage.title_main")}
      </h2>
      <p className="text-green-300 text-base sm:text-xl font-semibold">
        {translate("loginPage.auth_subtitle")}
      </p>
    </motion.div>
  );
}
function LogoBanner({ logoSrc }: { logoSrc: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className="flex justify-center mb-6"
    >
      {/* Responsive: 96 px on mobile → 112 px on md+ */}
      <img
        src={logoSrc}
        alt="Logo DGAPR"
        className="w-24 h-24 md:w-28 md:h-28 object-contain"
      />
    </motion.div>
  );
}
function PageHeadingProfile() {
  const { translate } = useI18n();
  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.1, ease: "easeOut" }}
      className="text-center mb-6"
    >
      {/* العنوان الرئيسي – أبيض */}
      <h2
        className="text-white text-xl sm:text-2xl font-semibold mb-2"
        style={{ fontFamily: "'Times New Roman', Times, serif" }}
      >
        {translate("firstLoginChangePassword.title")}
      </h2>

      {/* العنوان الفرعي – أخضر فاتح */}
      <p className="text-green-300 text-base sm:text-lg font-medium">
        {translate("firstLoginChangePassword.subtitle")}
      </p>
    </motion.div>
  );
}
function SidebarHeader({
  logoSrc,
  menuTitle,
  onClose,
  isRtl,
}: {
  logoSrc: string;
  menuTitle: string;
  onClose: () => void;
  isRtl: boolean;
}) {
  const { translate } = useI18n();

  const headerTextAlign = isRtl ? "text-right" : "text-left";

  return (
    <div className="shrink-0 px-5 pt-6 pb-4">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div
          className="
            w-12 h-12 rounded-full overflow-hidden shrink-0
            ring-2 ring-green-400/30
            shadow-[0_0_20px_rgba(74,222,128,0.2)]
          "
        >
          <img
            src={logoSrc}
            alt="logo"
            className="w-full h-full object-contain"
          />
        </div>

        <div className="flex-1 text-center">
          <p className="font-extrabold text-lg xl:text-xl text-white">
            {translate("nav.title_main")}
          </p>

          <p
            className="
              text-green-400 font-extrabold leading-6
              text-lg xl:text-xl mt-1
            "
          >
            {translate("nav.title_sub")}
          </p>
        </div>

        <motion.button
          whileHover={{ rotate: 90, scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={onClose}
          className="
            p-2 rounded-xl bg-white/5 hover:bg-red-500/15
            text-white/35 hover:text-red-300
            border border-transparent hover:border-red-500/20
            transition-all shrink-0
          "
        >
          <X size={15} />
        </motion.button>
      </div>

      <motion.div
        key={menuTitle}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="
          flex items-center gap-2.5 px-3 py-2.5 rounded-xl
          bg-green-500/10 border border-green-500/20
        "
      >
        <span
          className="
            w-2 h-2 rounded-full bg-green-400 shrink-0
            shadow-[0_0_8px_rgba(74,222,128,0.9)]
            animate-pulse
          "
        />

        <span
          className={`
            text-green-300 text-md font-extrabold
            flex-1 min-w-0 truncate ${headerTextAlign}
          `}
        >
          {menuTitle}
        </span>
      </motion.div>

      <div
        className="
          mt-4 h-px bg-gradient-to-r
          from-transparent via-green-500/20 to-transparent
        "
      />
    </div>
  );
}
const THEME = {
  titleIcon: "text-green-400",
} as const;

function PageHeader({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className="flex items-center justify-center gap-3 mb-2"
    >
      <span className={THEME.titleIcon}>{icon}</span>
      <h1
        className="font-extrabold text-2xl md:text-4xl text-white"
        style={{ fontFamily: "'Times New Roman', Times, serif" }}
      >
        {title}
      </h1>
    </motion.div>
  );
}
function UserAvatar({ name }: { name: string }) {
  // أخذ أول حرف من كل كلمة (حتى حرفين)
  const initials = name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div
      className="w-16 h-16 rounded-full shrink-0
                    bg-gradient-to-br from-green-500/30 to-green-800/30
                    border-2 border-green-400/30
                    flex items-center justify-center
                    shadow-[0_0_24px_rgba(74,222,128,0.2)]"
    >
      <span className="text-green-300 font-extrabold text-xl leading-none">
        {initials}
      </span>
    </div>
  );
}
function SectionTitle({
  icon,
  title,
}: {
  icon: React.ReactNode;
  title: string;
}) {
  return (
    <div className="flex items-center gap-2.5 mb-5">
      <span className="text-green-400">{icon}</span>
      <h2
        className="text-white font-semibold text-lg"
        style={{ fontFamily: "'Times New Roman', Times, serif" }}
      >
        {title}
      </h2>
    </div>
  );
}
function DatabasePageHeader({ dbId }: { dbId: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.1 }}
      className="flex flex-col items-center gap-3 mb-6"
    >
      <div
        className="w-14 h-14 rounded-full bg-green-500/15 border border-green-500/25
                      flex items-center justify-center
                      shadow-[0_0_20px_rgba(74,222,128,0.18)]"
      >
        <Database size={24} className="text-green-400" />
      </div>
      <h1
        className="text-white font-extrabold text-2xl md:text-3xl text-center"
        style={{ fontFamily: "'Times New Roman', Times, serif" }}
      >
        استعلامات قاعدة البيانات
      </h1>
      <span className="text-white/30 text-xs font-mono">DB #{dbId}</span>
      <div className="w-16 h-px bg-gradient-to-r from-transparent via-green-400/40 to-transparent" />
    </motion.div>
  );
}
interface PageHeaderProps {
  title: string;
  icon: LucideIcon;
}

export function CustomPageHeader({
  title,
  icon: Icon,
}: PageHeaderProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="flex flex-col items-center gap-3 mb-6"
    >
      <div
        className="
          w-14 h-14 rounded-full
          bg-green-500/15 border border-green-500/25
          flex items-center justify-center
          shadow-[0_0_20px_rgba(74,222,128,0.18)]
        "
      >
        <Icon size={24} className="text-green-400" />
      </div>

      <h1
        className="text-white font-extrabold text-2xl md:text-3xl text-center"
        style={{ fontFamily: "'Times New Roman', Times, serif" }}
      >
        {title}
      </h1>

      <div className="w-16 h-px bg-gradient-to-r from-transparent via-green-400/40 to-transparent" />
    </motion.div>
  );
}

export {
  PageHeading,
  LogoBanner,
  PageHeadingProfile,
  SidebarHeader,
  PageHeader,
  UserAvatar,
  SectionTitle,
  DatabasePageHeader,
};
