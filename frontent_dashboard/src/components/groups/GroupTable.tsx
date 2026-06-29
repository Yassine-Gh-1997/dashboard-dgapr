"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Eye, Edit, Trash2, Users } from "lucide-react";
import { GroupRead } from "@/lib/api/types";

const THEME = {
  thCell:
    "px-4 py-3 text-right text-xs font-bold text-white/50 tracking-wider uppercase",

  tdCell: "px-4 py-3 text-sm text-white/80 align-middle",

  rowHover:
    "border-b border-white/5 hover:bg-white/5 transition-colors duration-150",

  chipGreen:
    "inline-flex px-2 py-0.5 rounded-full text-xs bg-green-500/10 text-green-300 border border-green-500/20",

  chipBlue:
    "inline-flex px-2 py-0.5 rounded-full text-xs bg-blue-500/10 text-blue-300 border border-blue-500/20",

  btnView:
    "p-1.5 rounded-lg bg-white/8 hover:bg-green-500/20 text-white/50 hover:text-green-300 transition-all",

  btnEdit:
    "p-1.5 rounded-lg bg-white/8 hover:bg-blue-500/20 text-white/50 hover:text-blue-300 transition-all",

  btnDelete:
    "p-1.5 rounded-lg bg-white/8 hover:bg-red-500/20 text-white/50 hover:text-red-300 transition-all",
} as const;

interface Props {
  groups: GroupRead[];
  onDelete: (id: number) => void;
}

// ─────────────────────────────────────────────────────────────
// Chips
// ─────────────────────────────────────────────────────────────
function PermissionChips({
  permissions,
}: {
  permissions?: { name: string }[];
}) {
  if (!permissions?.length) {
    return <span className="text-white/25 text-xs">—</span>;
  }

  return (
    <div className="flex flex-wrap gap-1">
      {permissions.map((p, i) => (
        <span key={i} className={THEME.chipGreen}>
          {p.name}
        </span>
      ))}
    </div>
  );
}

function ResourceChips({ resources }: { resources?: { name: string }[] }) {
  if (!resources?.length) {
    return <span className="text-white/25 text-xs">—</span>;
  }

  return (
    <div className="flex flex-wrap gap-1">
      {resources.map((r, i) => (
        <span key={i} className={THEME.chipBlue}>
          {r.name}
        </span>
      ))}
    </div>
  );
}

function ActionButtons({
  groupId,
  onDelete,
}: {
  groupId: number;
  onDelete: (id: number) => void;
}) {
  return (
    <div className="flex items-center gap-1.5 justify-end">
      <Link
        href={`/dashboard/groups/${groupId}`}
        className={THEME.btnView}
        title="عرض"
      >
        <Eye size={14} />
      </Link>

      <Link
        href={`/dashboard/groups/${groupId}/edit`}
        className={THEME.btnEdit}
        title="تعديل"
      >
        <Edit size={14} />
      </Link>

      <button
        onClick={() => onDelete(groupId)}
        className={THEME.btnDelete}
        title="حذف"
      >
        <Trash2 size={14} />
      </button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Main Table
// ─────────────────────────────────────────────────────────────
export default function GroupTable({ groups, onDelete }: Props) {
  if (!groups?.length) {
    return (
      <div className="flex flex-col items-center py-16 text-white/25 gap-3">
        <Users size={40} className="opacity-30" />
        <p className="text-sm">لا توجد مجموعات</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full table-auto border-collapse">
        <thead>
          <tr className="border-b border-white/10">
            <th className={THEME.thCell}>#</th>
            <th className={THEME.thCell}>الاسم</th>
            <th className={THEME.thCell}>الوصف</th>
            <th className={THEME.thCell}>الصلاحيات</th>
            <th className={THEME.thCell}>الموارد</th>
            <th className={THEME.thCell}>إجراءات</th>
          </tr>
        </thead>

        <tbody>
          {groups.map((group, idx) => (
            <motion.tr
              key={group.id}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{
                delay: idx * 0.03,
                duration: 0.2,
              }}
              className={THEME.rowHover}
            >
              <td className={`${THEME.tdCell} text-white/35 font-mono text-xs`}>
                {idx + 1}
              </td>

              <td className={`${THEME.tdCell} font-semibold text-white`}>
                {group.name}
              </td>

              <td className={`${THEME.tdCell} text-white/60`}>
                {group.description?.trim() || "—"}
              </td>

              <td className={THEME.tdCell}>
                <PermissionChips permissions={group.permissions} />
              </td>

              <td className={THEME.tdCell}>
                <ResourceChips resources={group.resources} />
              </td>

              <td className={THEME.tdCell}>
                <ActionButtons groupId={group.id} onDelete={onDelete} />
              </td>
            </motion.tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
