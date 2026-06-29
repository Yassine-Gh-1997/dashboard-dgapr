import { motion } from "framer-motion";
import { Shell } from "./floatingOrb";
const THEME = {
  spinner: "border-green-400 border-t-transparent",
} as const;
function LoadingSpinner() {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-4">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
        className={`w-10 h-10 rounded-full border-4 ${THEME.spinner}`}
      />
      <p className="text-white/50 text-sm">جارٍ التحميل...</p>
    </div>
  );
}
function Spinner() {
  return (
    <Shell>
      <div className="flex min-h-screen items-center justify-center">
        <div className="z-10 flex flex-col items-center gap-5">
          <div className="relative h-14 w-14">
            <div className="absolute inset-0 rounded-full border-4 border-green-800" />
            <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-green-400" />
          </div>
          <p className="text-lg font-semibold text-white/70">جاري جلب البيانات…</p>
        </div>
      </div>
    </Shell>
  );
}
export { LoadingSpinner,Spinner };
