import { motion } from "framer-motion";

function Toast({
  msg,
  type,
  onDone,
}: {
  msg: string;
  type: "success" | "error";
  onDone: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      onAnimationComplete={() => setTimeout(onDone, 2500)}
      className={`fixed top-5 left-1/2 -translate-x-1/2 z-[70]
                  flex items-center gap-2 px-5 py-3 rounded-2xl shadow-2xl border text-sm font-semibold
                  ${
                    type === "success"
                      ? "bg-green-900/80 border-green-500/30 text-green-300"
                      : "bg-red-900/80 border-red-500/30 text-red-300"
                  }`}
    >
      {type === "success" ? "✓" : "✕"} {msg}
    </motion.div>
  );
}
export { Toast };
