const THEME = {
  iconBoxRoot:
    "w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-all",

  iconRootIdle:
    "bg-white/6 text-white/35 group-hover:bg-white/12 group-hover:text-white/60",

  iconRootActive: "bg-green-500/20 text-green-400 ring-1 ring-green-400/30",

  iconBoxSub:
    "w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-all",

  iconSubIdle:
    "bg-white/5 text-white/25 group-hover:bg-white/10 group-hover:text-white/50",

  iconSubActive: "bg-green-500/15 text-green-400",
} as const;
function FloatingOrb({ style }: { style: React.CSSProperties }) {
  return (
    <div
      className="pointer-events-none absolute rounded-full blur-3xl opacity-20 animate-pulse"
      style={style}
    />
  );
}
function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div
      dir="rtl"
      className="relative min-h-screen min-w-0 overflow-hidden
                 bg-[radial-gradient(ellipse_at_top,var(--tw-gradient-stops))]
                 from-green-900 via-black to-black"
    >
      <FloatingOrb
        style={{
          width: 500,
          height: 500,
          background: "#16a34a",
          top: -150,
          right: -150,
        }}
      />
      <FloatingOrb
        style={{
          width: 350,
          height: 350,
          background: "#15803d",
          bottom: -100,
          left: -100,
        }}
      />
      <FloatingOrb
        style={{
          width: 180,
          height: 180,
          background: "#166534",
          top: "40%",
          left: "30%",
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.5) 1px,transparent 1px)," +
            "linear-gradient(90deg,rgba(255,255,255,.5) 1px,transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />
      {children}
    </div>
  );
}
function FixedBackground() {
  return (
    <>
      {/* الطبقة المتدرجة الخضراء-السوداء */}
      <div className="fixed inset-0 z-0 bg-gradient-to-br from-black via-green-800 to-black" />

      {/* كرات الضوء الزخرفية – fixed حتى تبقى في مكانها */}
      <FloatingOrb
        style={{
          position: "fixed",
          width: 500,
          height: 500,
          background: "#16a34a",
          top: -150,
          right: -150,
          zIndex: 0,
        }}
      />
      <FloatingOrb
        style={{
          position: "fixed",
          width: 350,
          height: 350,
          background: "#15803d",
          bottom: -100,
          left: -100,
          zIndex: 0,
        }}
      />
      <FloatingOrb
        style={{
          position: "fixed",
          width: 200,
          height: 200,
          background: "#166534",
          top: "40%",
          left: "50%",
          zIndex: 0,
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />
    </>
  );
}
// ─────────────────────────────────────────────────────────────
// ICON BOX
// ─────────────────────────────────────────────────────────────
function IconBox({
  icon,
  isActive,
  isRoot,
}: {
  icon: React.ReactNode;
  isActive: boolean;
  isRoot: boolean;
}) {
  return (
    <span
      className={`
      ${isRoot ? THEME.iconBoxRoot : THEME.iconBoxSub}
      ${
        isRoot
          ? isActive
            ? THEME.iconRootActive
            : THEME.iconRootIdle
          : isActive
            ? THEME.iconSubActive
            : THEME.iconSubIdle
      }
    `}
    >
      {icon}
    </span>
  );
}

export { Shell, FloatingOrb, FixedBackground, IconBox };
