"use client";


import React          from "react";
import Link           from "next/link";
import { motion }     from "framer-motion";
import { Database, List, Pencil, Trash2 } from "lucide-react";
import { DatabaseOut } from "@/lib/api/db_queries/types";

import { PermissionGate } from "@/components/auth/PermissionGate";
import { PERMISSIONS }    from "@/lib/permissions";

// ─────────────────────────────────────────────────────────────
//  THEME
// ─────────────────────────────────────────────────────────────
const THEME = {
  th: "px-4 py-3 text-right text-xs font-bold text-white/40 tracking-wider uppercase",
  td: "px-4 py-3 text-sm text-white/75 align-middle",
  rowHover: "border-b border-white/5 hover:bg-white/5 transition-colors duration-150",
  btnEdit: "p-1.5 rounded-lg bg-white/8 hover:bg-green-500/20 text-white/40 hover:text-green-300 transition-all",
  btnDel:  "p-1.5 rounded-lg bg-white/8 hover:bg-red-500/20 text-white/40 hover:text-red-300 transition-all",
  btnList: "p-1.5 rounded-lg bg-white/8 hover:bg-blue-500/20 text-white/40 hover:text-blue-300 transition-all",
} as const;

// ─────────────────────────────────────────────────────────────
//  ActionBtn — بدون تغيير
// ─────────────────────────────────────────────────────────────
function ActionBtn({
  className, onClick, href, title, children,
}: {
  className: string; onClick?: () => void; href?: string;
  title: string; children: React.ReactNode;
}) {
  if (href) {
    return <Link href={href} className={className} title={title}>{children}</Link>;
  }
  return <button onClick={onClick} className={className} title={title}>{children}</button>;
}

// ─────────────────────────────────────────────────────────────
//  DatabaseRow — مع الصلاحيات
// ─────────────────────────────────────────────────────────────
function DatabaseRow({
  db, index, onDelete,
}: {
  db: DatabaseOut; index: number; onDelete: (id: number) => void;
}) {
  return (
    <motion.tr
      initial={{ opacity: 0, x: 10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.04, duration: 0.2 }}
      className={THEME.rowHover}
    >
      <td className={`${THEME.td} text-white/30 font-mono text-xs`}>{db.id}</td>
      <td className={`${THEME.td} text-white font-semibold`}>{db.alias}</td>
      <td className={THEME.td}>
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs
                         bg-white/8 border border-white/10 text-white/55">
          {db.query_count}
        </span>
      </td>

      {/* الإجراءات — كل زر بصلاحيته الخاصة */}
      <td className={THEME.td}>
        <div className="flex items-center gap-1.5 justify-end">

          {/* تعديل — EDIT_DATABASE */}
          <PermissionGate permission={PERMISSIONS.EDIT_DATABASE}>
            <ActionBtn href={`/dashboard/databases/${db.id}/edit`} className={THEME.btnEdit} title="تعديل">
              <Pencil size={14} />
            </ActionBtn>
          </PermissionGate>

          {/* استعلامات — VIEW_DB_QUERIES */}
          <PermissionGate permission={PERMISSIONS.VIEW_DB_QUERIES}>
            <ActionBtn href={`/dashboard/databases/${db.id}/queries`} className={THEME.btnList} title="الاستعلامات">
              <List size={14} />
            </ActionBtn>
          </PermissionGate>

          {/* حذف — DELETE_DATABASE */}
          <PermissionGate permission={PERMISSIONS.DELETE_DATABASE}>
            <ActionBtn onClick={() => onDelete(db.id)} className={THEME.btnDel} title="حذف">
              <Trash2 size={14} />
            </ActionBtn>
          </PermissionGate>

        </div>
      </td>
    </motion.tr>
  );
}

// ─────────────────────────────────────────────────────────────
//  DatabaseTable — المكوّن الرئيسي
// ─────────────────────────────────────────────────────────────
interface Props {
  databases: DatabaseOut[];
  onDelete:  (id: number) => void;
}

export default function DatabaseTable({ databases, onDelete }: Props) {
  return (
    <table className="w-full table-auto border-collapse">
      <thead>
        <tr className="border-b border-white/10">
          <th className={THEME.th}>#</th>
          <th className={THEME.th}>الاسم</th>
          <th className={THEME.th}>عدد الاستعلامات</th>
          <th className={THEME.th}>إجراءات</th>
        </tr>
      </thead>
      <tbody>
        {databases.length === 0 ? (
          <tr>
            <td colSpan={4} className="py-16 text-center">
              <div className="flex flex-col items-center gap-3 text-white/20">
                <Database size={36} className="opacity-30" />
                <p className="text-sm">لا توجد قواعد بيانات</p>
              </div>
            </td>
          </tr>
        ) : (
          databases.map((db, idx) => (
            <DatabaseRow key={db.id} db={db} index={idx} onDelete={onDelete} />
          ))
        )}
      </tbody>
    </table>
  );
}