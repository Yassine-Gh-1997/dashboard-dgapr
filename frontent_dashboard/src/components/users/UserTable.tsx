"use client";

// ─────────────────────────────────────────────────────────────
// 👥 UserTable.tsx
// Users table with permission-based actions
// ─────────────────────────────────────────────────────────────

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Eye, Pencil, Users, Trash2 } from "lucide-react";

import { User } from "@/lib/api/types";
import { PERMISSIONS } from "@/lib/permissions";
import { useAuth } from "@/context/AuthContext";

// ─────────────────────────────────────────────────────────────
// 🎨 Theme Styles
// ─────────────────────────────────────────────────────────────

const THEME = {
  thCell:
    "px-4 py-3 text-right text-xs font-bold text-white/50 tracking-wider uppercase",

  tdCell:
    "px-4 py-3 text-sm text-white/80 align-middle",

  rowHover:
    "border-b border-white/5 hover:bg-white/5 transition-colors duration-150",

  badgeOn:
    "inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-green-500/15 text-green-300 border border-green-500/20",

  badgeOff:
    "inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-red-500/15 text-red-300 border border-red-500/20",

  chip:
    "inline-flex px-2 py-0.5 rounded-full text-xs bg-white/8 text-white/60 border border-white/10",

  btnView:
    "p-1.5 rounded-lg bg-white/8 hover:bg-green-500/20 text-white/50 hover:text-green-300 transition-all",

  btnEdit:
    "p-1.5 rounded-lg bg-white/8 hover:bg-blue-500/20 text-white/50 hover:text-blue-300 transition-all",

  btnGroup:
    "p-1.5 rounded-lg bg-white/8 hover:bg-yellow-500/20 text-white/50 hover:text-yellow-300 transition-all",

  btnDel:
    "p-1.5 rounded-lg bg-white/8 hover:bg-red-500/20 text-white/50 hover:text-red-300 transition-all",
} as const;

// ─────────────────────────────────────────────────────────────
// 📝 Props
// ─────────────────────────────────────────────────────────────

type Props = {
  users: User[];
  onDelete: (id: number) => void;
  onAssignGroups: (id: number) => void;
};

// ─────────────────────────────────────────────────────────────
// 🟢 Status Badge Component
// ─────────────────────────────────────────────────────────────

function StatusBadge({
  active,
}: {
  active: boolean;
}) {
  return (
    <span className={active ? THEME.badgeOn : THEME.badgeOff}>
      <span
        className={`w-1.5 h-1.5 rounded-full mr-1 ${
          active ? "bg-green-400" : "bg-red-400"
        }`}
      />

      {active ? "نشط" : "غير نشط"}
    </span>
  );
}

// ─────────────────────────────────────────────────────────────
// 🏷️ Groups Component
// ─────────────────────────────────────────────────────────────

function GroupChips({
  groups,
}: {
  groups: { name: string }[];
}) {
  if (!groups || groups.length === 0) {
    return (
      <span className="text-white/25 text-xs">
        —
      </span>
    );
  }

  return (
    <div className="flex flex-wrap gap-1">
      {groups.map((group, index) => (
        <span
          key={index}
          className={THEME.chip}
        >
          {group.name}
        </span>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// 🔐 Action Buttons
// ─────────────────────────────────────────────────────────────

function ActionButtons({
  userId,
  onDelete,
  onAssignGroups,
}: {
  userId: number;
  onDelete: (id: number) => void;
  onAssignGroups: (id: number) => void;
}) {
  const { hasPermission } = useAuth();

  const canView =
    hasPermission(PERMISSIONS.LOOK_USER);

  const canEdit =
    hasPermission(PERMISSIONS.EDIT_USER);

  const canAssign =
    hasPermission(PERMISSIONS.ASSIGN_GROUP);

  const canDelete =
    hasPermission(PERMISSIONS.DELETE_USER);

  return (
    <div className="flex items-center gap-1.5 justify-end">

      {/* View */}
      {canView && (
        <Link
          href={`/dashboard/users/${userId}`}
          className={THEME.btnView}
          title="عرض"
        >
          <Eye size={14} />
        </Link>
      )}

      {/* Edit */}
      {canEdit && (
        <Link
          href={`/dashboard/users/${userId}/edit`}
          className={THEME.btnEdit}
          title="تعديل"
        >
          <Pencil size={14} />
        </Link>
      )}

      {/* Assign Groups */}
      {canAssign && (
        <button
          onClick={() =>
            onAssignGroups(userId)
          }
          className={THEME.btnGroup}
          title="تعيين مجموعات"
        >
          <Users size={14} />
        </button>
      )}

      {/* Delete */}
      {canDelete && (
        <button
          onClick={() => onDelete(userId)}
          className={THEME.btnDel}
          title="حذف"
        >
          <Trash2 size={14} />
        </button>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// 👥 Main UserTable Component
// ─────────────────────────────────────────────────────────────

export default function UserTable({
  users,
  onDelete,
  onAssignGroups,
}: Props) {
  const { hasPermission } = useAuth();

  // Empty State
  if (users.length === 0) {
    return (
      <div className="flex flex-col items-center py-16 text-white/25 gap-3">
        <Users
          size={40}
          className="opacity-30"
        />

        <p className="text-sm">
          لا يوجد مستخدمون
        </p>
      </div>
    );
  }

  const hasAnyActionPermission =
    hasPermission(PERMISSIONS.LOOK_USER) ||
    hasPermission(PERMISSIONS.EDIT_USER) ||
    hasPermission(PERMISSIONS.ASSIGN_GROUP) ||
    hasPermission(PERMISSIONS.DELETE_USER);

  return (
    <table className="w-full table-auto border-collapse">

      {/* Header */}
      <thead>
        <tr className="border-b border-white/10">

          <th className={THEME.thCell}>#</th>

          <th className={THEME.thCell}>
            الاسم الكامل
          </th>

          <th className={THEME.thCell}>
            البريد الإلكتروني
          </th>

          <th className={THEME.thCell}>
            اللغة
          </th>

          <th className={THEME.thCell}>
            الحالة
          </th>

          <th className={THEME.thCell}>
            المجموعات
          </th>

          {hasAnyActionPermission && (
            <th className={THEME.thCell}>
              إجراءات
            </th>
          )}
        </tr>
      </thead>

      {/* Body */}
      <tbody>
        {users.map((user, index) => (
          <motion.tr
            key={user.id}
            initial={{
              opacity: 0,
              x: 10,
            }}
            animate={{
              opacity: 1,
              x: 0,
            }}
            transition={{
              delay: index * 0.03,
              duration: 0.2,
            }}
            className={THEME.rowHover}
          >
            <td
              className={`${THEME.tdCell} text-white/35 font-mono text-xs`}
            >
              {index + 1}
            </td>

            <td
              className={`${THEME.tdCell} font-semibold text-white`}
            >
              {user.full_name}
            </td>

            <td
              className={`${THEME.tdCell} font-mono text-xs text-white/60`}
            >
              {user.email}
            </td>

            <td className={THEME.tdCell}>
              <span className="uppercase text-xs font-bold text-white/50">
                {user.language}
              </span>
            </td>

            <td className={THEME.tdCell}>
              <StatusBadge
                active={user.is_active}
              />
            </td>

            <td className={THEME.tdCell}>
              <GroupChips
                groups={user.groups || []}
              />
            </td>

            {hasAnyActionPermission && (
              <td className={THEME.tdCell}>
                <ActionButtons
                  userId={user.id}
                  onDelete={onDelete}
                  onAssignGroups={
                    onAssignGroups
                  }
                />
              </td>
            )}
          </motion.tr>
        ))}
      </tbody>
    </table>
  );
}