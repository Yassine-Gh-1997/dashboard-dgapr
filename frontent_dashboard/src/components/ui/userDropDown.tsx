import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, LogOut, User } from "lucide-react";
import { useEffect, useRef, useState } from "react";

function UserDropdown({
  displayName,
  userType,
  onLogout,
  isRtl,
}: {
  displayName: string;
  userType: string;
  onLogout: () => void;
  isRtl: boolean;
}) {
  // ① حالة الفتح/الإغلاق
  const [open, setOpen] = useState(false);

  // ② ref على الحاوية الكاملة لاكتشاف الضغط خارجها
  const ref = useRef<HTMLDivElement>(null);

  // ③ إغلاق عند الضغط خارج الـ dropdown أو الضغط على Escape
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    if (open) {
      document.addEventListener("mousedown", handleOutside);
      document.addEventListener("keydown", handleEscape);
    }
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  return (
    // الحاوية النسبية – الـ dropdown يتموضع بداخلها
    <div ref={ref} className="relative">
      {/* ── زر بطاقة المستخدم (نفس التصميم الأصلي + cursor-pointer) ── */}
      <button
        onClick={() => setOpen((p) => !p)}
        className="group flex items-center gap-2 rounded-full border border-green-600/40
                   bg-white/5 px-3 md:px-4 py-1.5 backdrop-blur-sm
                   transition-all hover:bg-white/10
                   hover:border-green-500/50 cursor-pointer"
      >
        {/* أيقونة المستخدم */}
        <div
          className="w-7 h-7 rounded-full bg-green-500/20 border border-green-400/30
                        flex items-center justify-center shrink-0"
        >
          <User size={14} className="text-green-300" />
        </div>

        {/* الاسم / الإيميل */}
        <span className="hidden sm:block font-bold text-white/90 text-sm">
          {displayName}
        </span>

        {/* ④ سهم صغير يشير للأسفل يتقلّب عند الفتح */}
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.2 }}
          className="text-green-400/60"
        >
          <ChevronDown size={13} />
        </motion.span>
      </button>

      {/* ④ القائمة المنسدلة — تظهر/تختفي بـ AnimatePresence */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            // يتموضع تحت الزر، ومن اليمين في RTL
            className={`
              absolute top-full mt-2 z-50
              w-52
              ${isRtl ? "right-0" : "left-0"}
              bg-black/85 backdrop-blur-2xl
              rounded-2xl overflow-hidden
              border border-white/10
              shadow-[0_20px_50px_rgba(0,0,0,0.7)]
            `}
          >
            {/* معلومات المستخدم في رأس الـ dropdown */}
            <div className="px-4 py-3 border-b border-white/8">
              <div className="flex items-center gap-2.5">
                <div
                  className="w-8 h-8 rounded-full bg-green-500/20 border border-green-400/30
                                flex items-center justify-center shrink-0"
                >
                  <User size={15} className="text-green-300" />
                </div>
                <div className="min-w-0">
                  {/* الاسم/الإيميل مقتطع بـ truncate لمنع التمدد */}
                  <p className="text-white/85 text-sm font-semibold truncate">
                    {userType}
                  </p>
                  <p className="text-green-400/60 text-xs">حساب نشط</p>
                </div>
              </div>
            </div>

            {/* ⑤ زر تسجيل الخروج — نفس ثيم زر الخروج في الـ sidebar */}
            <div className="p-2">
              <motion.button
                whileHover={{ x: isRtl ? -4 : 4 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  setOpen(false); // أغلق الـ dropdown أولاً
                  onLogout(); // ثم نفِّذ الخروج
                }}
                className="group w-full flex items-center gap-3
                           px-3 py-2.5 rounded-xl
                           bg-white/4 hover:bg-red-500/12
                           border border-transparent hover:border-red-500/20
                           text-white/50 hover:text-red-300
                           transition-all duration-200"
              >
                {/* أيقونة الخروج في مربع صغير */}
                <div
                  className="w-7 h-7 rounded-lg bg-white/5 group-hover:bg-red-500/15
                                flex items-center justify-center shrink-0 transition-all"
                >
                  <LogOut size={14} />
                </div>
                <span
                  className="text-sm font-semibold"
                  style={{ fontFamily: "'Times New Roman', Times, serif" }}
                >
                  تسجيل الخروج
                </span>
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
export { UserDropdown }