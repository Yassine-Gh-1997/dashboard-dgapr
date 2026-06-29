"use client";

import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useQueryClient, useQueries, useMutation } from "@tanstack/react-query";
import {
  Plus,
  Edit,
  Trash2,
  Shield,
  AlertTriangle,
  X,
  Save,
} from "lucide-react";

import { usePermissions } from "@/hooks/usePermissions";
import { useGroups } from "@/hooks/useGroups";
import { getPermissionGroups, deletePermission } from "@/lib/api/permissions";
import {
  Permission,
  PermissionCreate,
  PermissionUpdate,
  GroupRead,
} from "@/lib/api/types";
import { FixedBackground, FloatingOrb } from "@/components/ui/floatingOrb";
import SearchSortControls from "@/components/ui/SearchSortControls";
import Pagination from "@/components/ui/Pagination";
import { CustomPageHeader, PageHeader } from "@/components/ui/headings";
import {
  GlassInput,
  GlassSelect,
  MultiSelect,
  ToggleField,
} from "@/components/ui/input";
import { CustomFormField } from "@/components/ui/form";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Toast } from "@/components/ui/toast";
import { GroupsBadge, SuperuserBadge } from "@/components/ui/badge";
import router from "next/router";

const THEME = {
  glass: "bg-white/10 backdrop-blur-xl border border-white/20",
  glassDeep: "bg-black/50 backdrop-blur-2xl border border-white/12",
  label:
    "block text-white/50 text-[11px] font-bold tracking-wider uppercase mb-1.5",
  input:
    "w-full px-4 py-2.5 rounded-xl text-sm text-white placeholder-white/35 bg-white/10 border border-white/15 outline-none focus:ring-2 focus:ring-green-400 focus:border-transparent transition",
  btnPrimary:
    "flex items-center gap-2 px-5 py-2.5 rounded-xl bg-green-500 hover:bg-green-600 " +
    "text-white font-semibold shadow-lg transition-all duration-200 active:scale-95 text-sm",
  btnSecondary:
    "flex items-center gap-2 px-4 py-2 rounded-xl border border-white/15 bg-white/6 " +
    "text-white/60 hover:bg-white/12 hover:text-white transition-all text-sm active:scale-95",
  th: "px-3 py-3 text-right text-[11px] font-bold tracking-widest uppercase text-white/30 whitespace-nowrap",
  td: "px-3 py-3 text-sm text-right align-middle",
} as const;

// HTTP methods مع ألوانها
const METHOD_COLORS: Record<string, string> = {
  GET: "bg-green-500/15  text-green-300  border-green-500/25",
  POST: "bg-blue-500/15   text-blue-300   border-blue-500/25",
  PUT: "bg-amber-500/15  text-amber-300  border-amber-500/25",
  PATCH: "bg-purple-500/15 text-purple-300 border-purple-500/25",
  DELETE: "bg-red-500/15    text-red-300    border-red-500/25",
};
const HTTP_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;

function MethodBadge({ method }: { method: string }) {
  const cls =
    METHOD_COLORS[method] ?? "bg-white/10 text-white/50 border-white/15";
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-bold ${cls}`}
    >
      {method}
    </span>
  );
}

function PermissionsTable({
  permissions,
  permissionGroupsMap,
  permissionGroupsQueries,
  onEdit,
  onDelete,
  page,
  pageSize,
}: {
  permissions: Permission[];
  permissionGroupsMap: Record<number, GroupRead[]>;
  permissionGroupsQueries: any[];
  onEdit: (p: Permission) => void;
  onDelete: (id: number) => void;
  page: number;
  pageSize: number;
}) {
  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full min-w-[820px] table-fixed border-collapse">
        <thead>
          <tr className="border-b border-white/8">
            <th className={`${THEME.th} w-12`}>#</th>
            <th className={`${THEME.th} min-w-[130px]`}>الاسم</th>
            <th className={`${THEME.th} min-w-[160px]`}>Route</th>
            <th className={`${THEME.th} w-24`}>Method</th>
            <th className={`${THEME.th} w-24`}>Superuser</th>
            <th className={`${THEME.th} min-w-[140px]`}>المجموعات</th>
            <th className={`${THEME.th} w-24`}>إجراءات</th>
          </tr>
        </thead>
        <tbody>
          {permissions.length === 0 ? (
            <tr>
              <td
                colSpan={7}
                className="py-16 text-center text-white/25 text-sm"
              >
                لا توجد صلاحيات
              </td>
            </tr>
          ) : (
            permissions.map((perm, i) => {
              const isLoadingGroups = permissionGroupsQueries.some(
                (q: any, idx: number) =>
                  permissions[idx]?.id === perm.id && q.isLoading,
              );
              return (
                <motion.tr
                  key={perm.id}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: i * 0.03 }}
                  className="border-b border-white/6 last:border-0 hover:bg-white/4 transition-colors duration-150"
                >
                  <td className={THEME.td}>
                    <span className="text-white/25 text-xs font-mono">
                      {(page - 1) * pageSize + i + 1}
                    </span>
                  </td>
                  <td className={THEME.td}>
                    <span className="text-white/80 font-medium block truncate max-w-[120px]">
                      {perm.name}
                    </span>
                  </td>
                  <td className={THEME.td}>
                    <code className="text-green-300/60 text-xs block truncate max-w-[150px]">
                      {perm.route}
                    </code>
                  </td>
                  <td className={THEME.td}>
                    <MethodBadge method={perm.method} />
                  </td>
                  <td className={THEME.td}>
                    <SuperuserBadge value={perm.superuser_only} />
                  </td>
                  <td className={THEME.td}>
                    <GroupsBadge
                      groups={permissionGroupsMap[perm.id] ?? []}
                      loading={isLoadingGroups}
                    />
                  </td>
                  <td className={THEME.td}>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => onEdit(perm)}
                        className="w-7 h-7 flex items-center justify-center rounded-lg border
                                 border-green-500/20 bg-green-500/8 text-green-400/60
                                 hover:bg-green-500/20 hover:text-green-300 hover:border-green-400/40
                                 transition-all active:scale-90"
                        title="تعديل"
                      >
                        <Edit size={13} />
                      </button>
                      <button
                        onClick={() => onDelete(perm.id)}
                        className="w-7 h-7 flex items-center justify-center rounded-lg border
                                 border-red-500/20 bg-red-500/8 text-red-400/60
                                 hover:bg-red-500/20 hover:text-red-300 hover:border-red-400/40
                                 transition-all active:scale-90"
                        title="حذف"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </motion.tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}

interface FormState {
  name: string;
  route: string;
  method: string;
  superuser_only: boolean;
  groups: number[];
}

const EMPTY_FORM: FormState = {
  name: "",
  route: "",
  method: "GET",
  superuser_only: false,
  groups: [],
};

function PermissionModal({
  open,
  isEdit,
  form,
  groups,
  onChange,
  onSave,
  onClose,
  saving,
}: {
  open: boolean;
  isEdit: boolean;
  form: FormState;
  groups: GroupRead[];
  onChange: (patch: Partial<FormState>) => void;
  onSave: () => void;
  onClose: () => void;
  saving: boolean;
}) {
  if (!open) return null;
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-start justify-center
                 bg-black/65 backdrop-blur-sm overflow-y-auto py-6 px-4"
    >
      <motion.div
        initial={{ scale: 0.96, opacity: 0, y: 16 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.96, opacity: 0, y: 16 }}
        transition={{ type: "spring", stiffness: 280, damping: 28 }}
        className={`${THEME.glassDeep} w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden`}
      >
        {/* رأس النافذة */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center
                            bg-green-500/20 border border-green-400/25"
            >
              <Shield size={15} className="text-green-300" />
            </div>
            <h2 className="text-white font-bold text-base">
              {isEdit ? "تعديل الصلاحية" : "صلاحية جديدة"}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-xl
                       bg-white/5 hover:bg-red-500/15 text-white/30 hover:text-red-300
                       border border-transparent hover:border-red-500/20 transition-all"
          >
            <X size={14} />
          </button>
        </div>

        {/* جسم النافذة */}
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <CustomFormField label="الاسم">
              <GlassInput
                value={form.name}
                placeholder="read_users"
                onChange={(e) => onChange({ name: e.target.value })}
                required
              />
            </CustomFormField>
            <CustomFormField label="Route">
              <GlassInput
                value={form.route}
                placeholder="/api/users"
                onChange={(e) => onChange({ route: e.target.value })}
                required
              />
            </CustomFormField>
          </div>

          <CustomFormField label="HTTP Method">
            <GlassSelect
              value={form.method}
              onChange={(v) => onChange({ method: v })}
              options={HTTP_METHODS.map((m) => ({ label: m, value: m }))}
            />
          </CustomFormField>

          <ToggleField
            label="Superuser Only"
            checked={form.superuser_only}
            onChange={(v) => onChange({ superuser_only: v })}
          />

          <CustomFormField label="المجموعات">
            <MultiSelect
              groups={groups}
              selected={form.groups}
              onChange={(ids) => onChange({ groups: ids })}
            />
          </CustomFormField>
        </div>

        {/* تذييل */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-white/10">
          <button
            type="button"
            onClick={onClose}
            className={THEME.btnSecondary}
          >
            <X size={14} /> إلغاء
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className={`${THEME.btnPrimary} ${saving ? "opacity-60 cursor-not-allowed" : ""}`}
          >
            {saving ? (
              <motion.span
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 0.8, ease: "linear" }}
                className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full"
              />
            ) : (
              <Save size={14} />
            )}
            {isEdit ? "حفظ التعديلات" : "إنشاء الصلاحية"}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default function PermissionsPage() {
  // ── حالة التنقل ──────────────────────────────────────────
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);

  // ── حالة النافذة ─────────────────────────────────────────
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPermission, setEditingPerm] = useState<Permission | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // ── حالة الحذف + Toast ───────────────────────────────────
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);
  const [toast, setToast] = useState<{
    msg: string;
    type: "success" | "error";
  } | null>(null);
  const showToast = (msg: string, type: "success" | "error") =>
    setToast({ msg, type });

  const queryClient = useQueryClient();

  // ── Hooks ─────────────────────────────────────────────────
  const {
    data: permissionsData,
    isLoading: loadingPermissions,
    create,
    update,
  } = usePermissions({ skip: (page - 1) * pageSize, limit: pageSize, search });

  const permissions = permissionsData?.data ?? [];
  const totalCount = permissionsData?.pagination?.total_count ?? 0;

  const { data: groupsData, isLoading: loadingGroups } = useGroups({
    skip: 0,
    limit: 200,
  });
  const groups = groupsData?.data ?? [];

  // جلب مجموعات كل صلاحية
  const permissionGroupsQueries = useQueries({
    queries: permissions.map((perm) => ({
      queryKey: ["permissionGroups", perm.id],
      queryFn: () => getPermissionGroups(perm.id),
      enabled: !!perm?.id,
    })),
  });

  const permissionGroupsMap = useMemo(() => {
    const map: Record<number, GroupRead[]> = {};
    permissionGroupsQueries.forEach((q, idx) => {
      const perm = permissions[idx];
      if (perm && q?.data) map[perm.id] = q.data;
    });
    return map;
  }, [permissionGroupsQueries, permissions]);

  // ✅ mutation للحذف — المُصحَّح
  const remove = useMutation({
    mutationFn: deletePermission,
    onSuccess: (data) => {
      // invalidateQueries يعمل على كل مفاتيح تبدأ بـ "permissions"
      // بما فيها ["permissions", { skip, limit, search }]
      queryClient.invalidateQueries({ queryKey: ["permissions"] });
      setPendingDeleteId(null);
      showToast(data.detail || "تم الحذف بنجاح", "success");
    },
    onError: (err: any) =>
      showToast(err?.message || "حدث خطأ أثناء الحذف", "error"),
  });

  // ── فتح النافذة ───────────────────────────────────────────
  const openModal = (permission?: Permission) => {
    if (permission) {
      setEditingPerm(permission);
      setForm({
        name: permission.name,
        route: permission.route,
        method: permission.method,
        superuser_only: permission.superuser_only,
        groups: permissionGroupsMap[permission.id]?.map((g) => g.id) || [],
      });
    } else {
      setEditingPerm(null);
      setForm(EMPTY_FORM);
    }
    setModalOpen(true);
  };

  // ── حفظ ───────────────────────────────────────────────────
  const handleSave = async () => {
    if (!form.name.trim() || !form.route.trim() || !form.method) {
      showToast("الاسم والمسار والميثود مطلوبة", "error");
      return;
    }
    setSaving(true);
    try {
      if (editingPermission) {
        await update.mutateAsync({
          id: editingPermission.id,
          data: form as PermissionUpdate,
        });
        showToast("تم تحديث الصلاحية بنجاح", "success");
      } else {
        await create.mutateAsync(form as PermissionCreate);
        showToast("تم إنشاء الصلاحية بنجاح", "success");
      }
      queryClient.invalidateQueries({ queryKey: ["permissions"] });
      setModalOpen(false);
      setForm(EMPTY_FORM);
    } catch (err: any) {
      showToast(err?.message || "حدث خطأ", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <FixedBackground />

      <AnimatePresence>
        {toast && (
          <Toast
            msg={toast.msg}
            type={toast.type}
            onDone={() => setToast(null)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {pendingDeleteId !== null && (
          <ConfirmDialog
            onConfirm={() => remove.mutate(pendingDeleteId!)}
            onCancel={() => setPendingDeleteId(null)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {modalOpen && (
          <PermissionModal
            open={modalOpen}
            isEdit={!!editingPermission}
            form={form}
            groups={groups}
            onChange={(patch) => setForm((p) => ({ ...p, ...patch }))}
            onSave={handleSave}
            onClose={() => {
              setModalOpen(false);
              setForm(EMPTY_FORM);
            }}
            saving={saving}
          />
        )}
      </AnimatePresence>

      <div
        dir="rtl"
        className="relative z-10 min-h-screen flex flex-col
                   w-full px-4 sm:px-6 lg:px-10 py-10 space-y-6"
      >
        {/* ── زر العودة — في نفس تدفق الصفحة فوق العنوان ── */}
        <div className="flex justify-start">
          <button
            onClick={() => router.back()}
            className="group flex items-center gap-2"
          >
            <div
              className="flex h-9 w-9 items-center justify-center rounded-full
                          border border-green-600/30 bg-white/5 backdrop-blur-sm
                          transition-all group-hover:border-green-400/60 group-hover:bg-green-900/40"
            >
              <svg
                className="h-4 w-4 text-green-400"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <span className="text-sm font-medium text-green-400/70 group-hover:text-green-300 transition-colors">
              العودة
            </span>
          </button>
        </div>

        <CustomPageHeader title="إدارة الصلاحيات" icon={Shield} />

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
        >
          <button onClick={() => openModal()} className={THEME.btnPrimary}>
            <Plus size={16} /> إضافة صلاحية
          </button>
          <SearchSortControls
            initialSearch=""
            sortOptions={[{ label: "الاسم", value: "name" }]}
            onSearch={(q) => {
              setSearch(q);
              setPage(1);
            }}
            onSortChange={() => {}}
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className={`${THEME.glass} rounded-2xl shadow-2xl overflow-hidden`}
        >
          <div className="px-5 py-3 border-b border-white/10">
            <p className="text-white/35 text-xs font-medium">
              {totalCount} صلاحية
            </p>
          </div>

          <div className="p-4">
            {loadingPermissions || loadingGroups ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                  className="w-8 h-8 rounded-full border-4 border-green-400 border-t-transparent"
                />
                <p className="text-white/35 text-sm">جارٍ التحميل...</p>
              </div>
            ) : (
              <>
                <PermissionsTable
                  permissions={permissions}
                  permissionGroupsMap={permissionGroupsMap}
                  permissionGroupsQueries={permissionGroupsQueries}
                  onEdit={openModal}
                  onDelete={setPendingDeleteId}
                  page={page}
                  pageSize={pageSize}
                />
                <div className="mt-5">
                  <Pagination
                    skip={(page - 1) * pageSize}
                    limit={pageSize}
                    total={totalCount}
                    onChange={(s) => setPage(Math.floor(s / pageSize) + 1)}
                  />
                </div>
              </>
            )}
          </div>
        </motion.div>
      </div>
    </>
  );
}
