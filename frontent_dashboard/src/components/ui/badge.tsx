import { GroupRead } from "@/lib/api/types";
import { motion } from "framer-motion";
import { Shield } from "lucide-react";

function CacheBadge({ enabled }: { enabled: boolean }) {
  return enabled ? (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border
                     bg-green-500/12 text-green-300 border-green-500/25 text-[10px] font-bold"
    >
      <Shield size={9} /> مُفعَّل
    </span>
  ) : (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border
                     bg-white/5 text-white/30 border-white/12 text-[10px] font-bold"
    >
      <Shield size={9} /> معطَّل
    </span>
  );
}
function GroupsBadge({
  groups,
  loading,
}: {
  groups: GroupRead[];
  loading: boolean;
}) {
  if (loading)
    return (
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
        className="w-4 h-4 rounded-full border-2 border-green-400 border-t-transparent"
      />
    );
  if (!groups.length) return <span className="text-white/20 text-xs">—</span>;
  const visible = groups.slice(0, 2);
  const extra = groups.length - 2;
  return (
    <div className="flex flex-wrap gap-1">
      {visible.map((g) => (
        <span
          key={g.id}
          className="px-2 py-0.5 rounded-full bg-white/8 border border-white/12
                                    text-white/50 text-[10px] font-medium"
        >
          {g.name}
        </span>
      ))}
      {extra > 0 && (
        <span
          className="px-2 py-0.5 rounded-full bg-white/5 border border-white/10
                         text-white/30 text-[10px]"
        >
          +{extra}
        </span>
      )}
    </div>
  );
}
function SuperuserBadge({ value }: { value: boolean }) {
  return value ? (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border
                     bg-red-500/12 text-red-300 border-red-500/25 text-[10px] font-bold"
    >
      <Shield size={9} /> نعم
    </span>
  ) : (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded-full border
                     bg-white/5 text-white/30 border-white/12 text-[10px] font-bold"
    >
      لا
    </span>
  );
}
export { CacheBadge, GroupsBadge,SuperuserBadge };
