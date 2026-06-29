"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { QueryOut } from "@/lib/api/db_queries/types"
import { Edit, Trash2 } from "lucide-react"
import { motion } from "framer-motion"
import { CacheBadge } from "./badge"

function Table({ className, ...props }: React.ComponentProps<"table">) {
  return (
    <div
      data-slot="table-container"
      className="relative w-full overflow-x-auto"
    >
      <table
        data-slot="table"
        className={cn("w-full caption-bottom text-sm", className)}
        {...props}
      />
    </div>
  )
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      className={cn("[&_tr]:border-b", className)}
      {...props}
    />
  )
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return (
    <tbody
      data-slot="table-body"
      className={cn("[&_tr:last-child]:border-0", className)}
      {...props}
    />
  )
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn(
        "bg-muted/50 border-t font-medium [&>tr]:last:border-b-0",
        className
      )}
      {...props}
    />
  )
}

function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        "hover:bg-muted/50 data-[state=selected]:bg-muted border-b transition-colors",
        className
      )}
      {...props}
    />
  )
}

function TableHead({ className, ...props }: React.ComponentProps<"th">) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        "text-foreground h-10 px-2 text-left align-middle font-medium whitespace-nowrap [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]",
        className
      )}
      {...props}
    />
  )
}

function TableCell({ className, ...props }: React.ComponentProps<"td">) {
  return (
    <td
      data-slot="table-cell"
      className={cn(
        "p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]",
        className
      )}
      {...props}
    />
  )
}

function TableCaption({
  className,
  ...props
}: React.ComponentProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      className={cn("text-muted-foreground mt-4 text-sm", className)}
      {...props}
    />
  )
}
const THEME = {
  th: "px-3 py-3 text-right text-[11px] font-bold tracking-widest uppercase text-white/30 whitespace-nowrap",
  td: "px-3 py-3 text-sm text-right align-middle",
} as const;
function QueriesTable({ queries, onEdit, onDelete }: {
  queries: QueryOut[];
  onEdit:   (q: QueryOut) => void;
  onDelete: (id: number)  => void;
}) {
  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full min-w-[860px] table-fixed border-collapse">
        <thead>
          <tr className="border-b border-white/8">
            <th className={`${THEME.th} w-12`}>#</th>
            <th className={`${THEME.th} min-w-[130px]`}>الاسم</th>
            {/* ← عمود SQL محدود العرض */}
            <th className={`${THEME.th} w-[180px]`}>SQL</th>
            <th className={`${THEME.th} min-w-[110px]`}>Cache Key</th>
            <th className={`${THEME.th} w-24`}>Refresh</th>
            <th className={`${THEME.th} w-20`}>TTL</th>
            <th className={`${THEME.th} w-20`}>Timeout</th>
            <th className={`${THEME.th} w-24`}>Cache</th>
            <th className={`${THEME.th} w-24`}>إجراءات</th>
          </tr>
        </thead>
        <tbody>
          {queries.length === 0 ? (
            <tr>
              <td colSpan={9} className="py-16 text-center text-white/25 text-sm">
                لا توجد استعلامات — أضف استعلاماً جديداً
              </td>
            </tr>
          ) : (
            queries.map((q, i) => (
              <motion.tr
                key={q.id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: i * 0.03 }}
                className="border-b border-white/6 last:border-0
                           hover:bg-white/4 transition-colors duration-150"
              >
                <td className={THEME.td}>
                  <span className="text-white/25 text-xs font-mono">{q.id}</span>
                </td>
                <td className={THEME.td}>
                  <span className="text-white/80 font-medium block truncate max-w-[120px]">
                    {q.name}
                  </span>
                </td>
                {/* SQL — مقلصة بـ max-w-[160px] + truncate */}
                <td className={THEME.td} title={q.sql}>
                  <code className="text-white/35 text-xs block truncate max-w-[160px]">
                    {q.sql}
                  </code>
                </td>
                <td className={THEME.td}>
                  <code className="text-green-300/60 text-xs block truncate max-w-[100px]">
                    {q.cache_key}
                  </code>
                </td>
                <td className={THEME.td}>
                  <span className="text-white/45 text-xs">{q.refresh_interval}s</span>
                </td>
                <td className={THEME.td}>
                  <span className="text-white/45 text-xs">{q.cache_ttl}s</span>
                </td>
                <td className={THEME.td}>
                  <span className="text-white/45 text-xs">{q.timeout_seconds}s</span>
                </td>
                <td className={THEME.td}>
                  <CacheBadge enabled={q.enable_cache} />
                </td>
                <td className={THEME.td}>
                  <div className="flex items-center gap-1.5">
                    <button onClick={() => onEdit(q)}
                      className="w-7 h-7 flex items-center justify-center rounded-lg border
                                 border-green-500/20 bg-green-500/8 text-green-400/60
                                 hover:bg-green-500/20 hover:text-green-300 hover:border-green-400/40
                                 transition-all active:scale-90" title="تعديل">
                      <Edit size={13} />
                    </button>
                    <button onClick={() => onDelete(q.id)}
                      className="w-7 h-7 flex items-center justify-center rounded-lg border
                                 border-red-500/20 bg-red-500/8 text-red-400/60
                                 hover:bg-red-500/20 hover:text-red-300 hover:border-red-400/40
                                 transition-all active:scale-90" title="حذف">
                      <Trash2 size={13} />
                    </button>
                  </div>
                </td>
              </motion.tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
  QueriesTable
}
