import * as React from "react";

import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { getRouteByLabel } from "@/app/config/cardRoutes";

function Card({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card"
      className={cn(
        "bg-card text-card-foreground flex flex-col gap-6 rounded-xl border py-6 shadow-sm",
        className,
      )}
      {...props}
    />
  );
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        "@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-1.5 px-6 has-data-[slot=card-action]:grid-cols-[1fr_auto] [.border-b]:pb-6",
        className,
      )}
      {...props}
    />
  );
}

function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-title"
      className={cn("leading-none font-semibold", className)}
      {...props}
    />
  );
}

function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-description"
      className={cn("text-muted-foreground text-sm", className)}
      {...props}
    />
  );
}

function CardAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-action"
      className={cn(
        "col-start-2 row-span-2 row-start-1 self-start justify-self-end",
        className,
      )}
      {...props}
    />
  );
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-content"
      className={cn("px-6", className)}
      {...props}
    />
  );
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-footer"
      className={cn("flex items-center px-6 [.border-t]:pt-6", className)}
      {...props}
    />
  );
}

const THEME = {
  card: "bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl",
} as const;

function GlassCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.2, ease: "easeOut" }}
      className={`${THEME.card} p-4 sm:p-6 ${className}`}
    >
      {children}
    </motion.div>
  );
}

function ListBadge({ isWarning = false }: { isWarning?: boolean }) {
  return (
    <div className="mt-3 flex items-center justify-center gap-2">
      {/* الخط الأيسر */}
      <div
        className={[
          "h-px w-0 rounded-full transition-all duration-500 group-hover:w-5",
          isWarning ? "bg-red-400/30" : "bg-green-400/30",
        ].join(" ")}
      />

      {/* الـ badge نفسه */}
      <div
        className={[
          "flex items-center gap-1.5 rounded-full border px-3 py-0.5",
          "text-[10px] font-semibold tracking-wide transition-all duration-300",
          isWarning
            ? "border-red-500/30 bg-red-500/10 text-red-400/70 group-hover:border-red-400/60 group-hover:bg-red-500/25 group-hover:text-red-300"
            : "border-green-500/20 bg-green-500/10 text-green-400/60 group-hover:border-green-400/40 group-hover:bg-green-500/20 group-hover:text-green-300",
        ].join(" ")}
      >
        {/* النقطة المتحركة */}
        <span className="relative flex h-1.5 w-1.5 shrink-0">
          <span
            className={[
              "absolute inline-flex h-full w-full animate-ping rounded-full",
              "opacity-0 transition-opacity duration-300 group-hover:opacity-60",
              isWarning ? "bg-red-400" : "bg-green-400",
            ].join(" ")}
          />
          <span
            className={[
              "relative inline-flex h-1.5 w-1.5 rounded-full transition-colors duration-300",
              isWarning
                ? "bg-red-500/60 group-hover:bg-red-400"
                : "bg-green-500/50 group-hover:bg-green-400",
            ].join(" ")}
          />
        </span>

        {/* النص */}
        <span>عرض القائمة</span>

        {/* السهم */}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 16 16"
          fill="currentColor"
          className="h-3 w-3 translate-x-1 opacity-0 transition-all duration-300
                     group-hover:translate-x-0 group-hover:opacity-100"
        >
          <path
            fillRule="evenodd"
            d="M9.78 4.22a.75.75 0 010 1.06L7.06 8l2.72 2.72a.75.75 0 11-1.06 1.06L5.47 8.53a.75.75 0 010-1.06l3.25-3.25a.75.75 0 011.06 0z"
            clipRule="evenodd"
          />
        </svg>
      </div>

      {/* الخط الأيمن */}
      <div
        className={[
          "h-px w-0 rounded-full transition-all duration-500 group-hover:w-5",
          isWarning ? "bg-red-400/30" : "bg-green-400/30",
        ].join(" ")}
      />
    </div>
  );
}

function ClickableStatCard({
  label,
  value,
  delay = 0,
  highlight = false,
  onClick,
}: {
  label: string;
  value: number;
  delay?: number;
  highlight?: boolean;
  onClick?: () => void;
}) {
  const hasRoute = !!getRouteByLabel(label);

  const isPercent =
    label.includes("نسبة") ||
    label.includes("الاكتظاظ") ||
    label.includes("الإكتضاض");

  const formatted = isPercent
    ? `${Number(value).toFixed(2)}%`
    : Number(value).toLocaleString("fr-FR");

  const isWarning = highlight && value > 0;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.35, delay }}
      whileHover={{ y: -4, scale: 1.02 }}
      onClick={hasRoute ? onClick : undefined}
      className={[
        "group relative overflow-hidden rounded-xl border",
        "bg-white/[0.07] px-4 py-4 text-center shadow-md backdrop-blur-sm",
        "transition-colors duration-200",
        hasRoute ? "cursor-pointer" : "cursor-default",
        isWarning
          ? "border-red-500/50 animate-pulse hover:border-red-400"
          : "border-green-700/30 hover:border-green-500/60 hover:bg-white/10",
      ].join(" ")}
    >
      <div
        className="pointer-events-none absolute inset-0 rounded-xl opacity-0
                     transition-opacity duration-300 group-hover:opacity-100"
        style={{
          boxShadow: isWarning
            ? "inset 0 0 20px rgba(248,113,113,0.08)"
            : "inset 0 0 20px rgba(74,222,128,0.08)",
        }}
      />

      <div className="mb-3 text-sm font-semibold leading-snug text-white/80 md:text-base font-[Arial,sans-serif]">
        {label}
      </div>

      <div
        className={[
          "text-2xl font-extrabold tracking-tight md:text-3xl font-[Arial,sans-serif]",
          isWarning
            ? "text-red-400"
            : highlight
              ? "animate-pulse bg-gradient-to-r from-yellow-300 to-amber-400 bg-clip-text text-transparent"
              : "text-white/80",
        ].join(" ")}
      >
        {formatted}
      </div>

      {/* ListBadge تظهر فقط للبطاقات التي لها route — مع تمرير isWarning */}
      {hasRoute && <ListBadge isWarning={isWarning} />}

      <div
        className={[
          "absolute inset-x-0 bottom-0 h-px bg-gradient-to-r",
          "opacity-0 transition-opacity group-hover:opacity-100",
          isWarning
            ? "from-transparent via-red-500/40 to-transparent"
            : "from-transparent via-green-500/40 to-transparent",
        ].join(" ")}
      />
    </motion.div>
  );
}

function ClickableSectionBlock({
  category,
  data,
  blockDelay = 0,
  warningCat = false,
  onCardClick,
}: {
  category: string;
  data: Record<string, number>;
  blockDelay?: number;
  warningCat?: boolean;
  onCardClick: (label: string) => void;
}) {
  const entries = Object.entries(data);
  const cols = Math.min(entries.length, 6);

  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: blockDelay }}
      className="relative overflow-hidden rounded-2xl border border-green-700/40
                 bg-white/5 px-5 pb-5 pt-4 shadow-xl backdrop-blur-xl"
    >
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px
                      bg-gradient-to-r from-transparent via-green-400/50 to-transparent"
      />
      <div className="mb-5 flex items-center gap-3">
        <div className="h-5 w-1 rounded-full bg-gradient-to-b from-green-400 to-green-700" />
        <h2 className="text-xl font-bold text-white font-[Arial,sans-serif]">
          {category}
        </h2>
      </div>
      <div
        className="grid gap-3"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {entries.map(([label, value], i) => (
          <ClickableStatCard
            key={label}
            label={label}
            value={value}
            delay={blockDelay + i * 0.05}
            highlight={warningCat}
            onClick={() => onCardClick(label)}
          />
        ))}
      </div>
    </motion.section>
  );
}

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardAction,
  CardDescription,
  CardContent,
  GlassCard,
  ListBadge,
  ClickableSectionBlock,
  ClickableStatCard,
};