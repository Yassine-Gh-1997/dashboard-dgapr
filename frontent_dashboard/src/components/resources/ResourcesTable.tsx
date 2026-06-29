"use client";

import React, { useState, useMemo, useEffect } from "react";
import { motion } from "framer-motion";
import { Search, X } from "lucide-react";

import { useResources } from "@/hooks/useResources";
import { Group, Resource, ResourceChild } from "@/lib/api/types";

// نوع الدالة المشتركة للتوست
type ToastFn = (msg: string, type: "success" | "error") => void;

// ─────────────────────────────────────────────────────────────
//  THEME
// ─────────────────────────────────────────────────────────────
const THEME = {
  input:
    "bg-white/10 border border-white/15 text-white placeholder-white/30 rounded-xl px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-green-400 focus:border-transparent transition",
  select:
    "bg-white/10 border border-white/15 text-white rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-green-400 transition appearance-none cursor-pointer",
  th: "px-3 py-3 text-right text-[11px] font-bold tracking-widest uppercase text-white/30 whitespace-nowrap",
  td: "px-3 py-3 text-sm text-right align-middle",
} as const;

// ─────────────────────────────────────────────────────────────
//  دالة recursive — تسطيح أسماء المكوّنات (بدون تغيير)
// ─────────────────────────────────────────────────────────────
function flattenComponents(components?: ResourceChild[]): string[] {
  if (!components?.length) return [];
  return components.flatMap((c) => [
    c.name,
    ...flattenComponents(c.components),
  ]);
}

// ─────────────────────────────────────────────────────────────
//  ① GlassSelect — قائمة منسدلة
// ─────────────────────────────────────────────────────────────
function GlassSelect({
  value,
  onChange,
  children,
}: React.SelectHTMLAttributes<HTMLSelectElement> & {
  children: React.ReactNode;
}) {
  return (
    <select value={value} onChange={onChange} className={THEME.select}>
      {children}
    </select>
  );
}

// ─────────────────────────────────────────────────────────────
//  ② PublicBadge — بادج عام/خاص
// ─────────────────────────────────────────────────────────────
function PublicBadge({ isPublic }: { isPublic: boolean }) {
  return isPublic ? (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded-full border
                     bg-green-500/12 text-green-300 border-green-500/25 text-[10px] font-bold"
    >
      عام
    </span>
  ) : (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded-full border
                     bg-white/5 text-white/35 border-white/12 text-[10px] font-bold"
    >
      خاص
    </span>
  );
}

// ─────────────────────────────────────────────────────────────
//  ③ TypeBadge — بادج نوع المورد
// ─────────────────────────────────────────────────────────────
function TypeBadge({ type }: { type: string }) {
  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded-full border
                     bg-blue-500/12 text-blue-300 border-blue-500/25 text-[10px] font-bold"
    >
      {type}
    </span>
  );
}

// ─────────────────────────────────────────────────────────────
//  NamesCell — خلية تعرض مصفوفة أسماء كـ pills مضغوطة
//  تعرض أول 2 ثم "+N"
// ─────────────────────────────────────────────────────────────
function NamesCell({ names }: { names: string[] }) {
  if (!names.length) return <span className="text-white/20 text-xs">—</span>;
  const visible = names.slice(0, 2);
  const extra = names.length - 2;
  return (
    <div className="flex flex-wrap gap-1">
      {visible.map((n, i) => (
        <span
          key={i}
          className="px-1.5 py-0.5 rounded bg-white/8 border border-white/10
                                  text-white/50 text-[10px]"
        >
          {n}
        </span>
      ))}
      {extra > 0 && (
        <span
          className="px-1.5 py-0.5 rounded bg-white/5 border border-white/8
                         text-white/25 text-[10px]"
        >
          +{extra}
        </span>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  ④ TablePager — ترقيم الصفحات داخل الجدول
// ─────────────────────────────────────────────────────────────
function TablePager({
  page,
  total,
  onChange,
}: {
  page: number;
  total: number;
  onChange: (p: number) => void;
}) {
  if (total <= 1) return null;

  // نافذة مقيدة: أول 5 صفحات + ...
  const pages = Array.from({ length: total }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === total || Math.abs(p - page) <= 2,
  );

  return (
    <div className="flex items-center justify-center gap-1.5 pt-4 border-t border-white/8 mt-4">
      <button
        onClick={() => onChange(page - 1)}
        disabled={page === 1}
        className="px-3 py-1.5 rounded-lg border border-white/12 bg-white/5
                   text-white/40 hover:text-white hover:bg-white/10
                   disabled:opacity-25 text-xs transition-all active:scale-90"
      >
        السابق
      </button>
      {pages.map((p, i) => (
        <React.Fragment key={p}>
          {i > 0 && pages[i - 1] !== p - 1 && (
            <span className="text-white/20 text-xs px-1">···</span>
          )}
          <button
            onClick={() => onChange(p)}
            className={`w-8 h-8 rounded-lg text-xs font-bold transition-all active:scale-90
                        ${
                          p === page
                            ? "bg-green-500/25 border border-green-400/50 text-green-300"
                            : "border border-white/10 text-white/40 hover:bg-white/10 hover:text-white"
                        }`}
          >
            {p}
          </button>
        </React.Fragment>
      ))}
      <button
        onClick={() => onChange(page + 1)}
        disabled={page === total}
        className="px-3 py-1.5 rounded-lg border border-white/12 bg-white/5
                   text-white/40 hover:text-white hover:bg-white/10
                   disabled:opacity-25 text-xs transition-all active:scale-90"
      >
        التالي
      </button>
    </div>
  );
}

interface Props {
  onSelect?: (resource: Resource) => void;
  pageSize?: number;
  onToast?: ToastFn; // 👈 prop جديد للتوست
}

export default function ResourcesTable({
  onSelect,
  pageSize = 10,
  onToast,
}: Props) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string | null>(null);
  const [publicFilter, setPublicFilter] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [activeId, setActiveId] = useState<number | null>(null);

  const { data, isLoading, error } = useResources({ skip: 0, limit: 4000 });

  // 👇 إطلاق توست عند فشل تحميل الموارد (داخل useEffect لتجنّب setState أثناء الـ render)
  useEffect(() => {
    if (error) onToast?.("فشل تحميل الموارد — تحقق من الاتصال", "error");
  }, [error, onToast]);

  // الفلترة — نفس الأصل
  const filteredData = useMemo(() => {
    if (!data || !Array.isArray(data)) return [];
    return data.filter((res: Resource) => {
      const matchSearch = res.name.toLowerCase().includes(search.toLowerCase());
      const matchType = typeFilter ? res.types === typeFilter : true;
      const matchPublic =
        publicFilter === "yes"
          ? res.is_public
          : publicFilter === "no"
            ? !res.is_public
            : true;
      return matchSearch && matchType && matchPublic;
    });
  }, [data, search, typeFilter, publicFilter]);

  const totalPages = Math.ceil(filteredData.length / pageSize);
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredData.slice(start, start + pageSize);
  }, [filteredData, currentPage, pageSize]);

  // أنواع المورد الفريدة للفلتر
  const types = useMemo(
    () =>
      data && Array.isArray(data)
        ? Array.from(new Set(data.map((r) => r.types)))
        : [],
    [data],
  );

  // ── حالة التحميل والخطأ ───────────────────────────────────
  if (isLoading)
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-3">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
          className="w-8 h-8 rounded-full border-4 border-green-400 border-t-transparent"
        />
        <p className="text-white/35 text-sm">جارٍ تحميل الموارد...</p>
      </div>
    );

  if (error)
    return (
      <div className="text-center py-12 text-red-400/70 text-sm">
        فشل تحميل الموارد — تحقق من الاتصال
      </div>
    );

  return (
    <div className="space-y-4">
      {/* شريط الفلاتر */}
      <div className="flex flex-wrap items-center gap-3">
        {/* بحث */}
        <div className="relative flex-1 min-w-[180px] max-w-xs">
          <Search
            size={14}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 pointer-events-none"
          />
          <input
            type="text"
            value={search}
            placeholder="بحث بالاسم..."
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            className={`${THEME.input} pr-9 w-full`}
          />
          {search && (
            <button
              onClick={() => {
                setSearch("");
                setCurrentPage(1);
              }}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/70"
            >
              <X size={13} />
            </button>
          )}
        </div>

        {/* فلتر النوع */}
        <GlassSelect
          value={typeFilter || ""}
          onChange={(e) => {
            setTypeFilter(e.target.value || null);
            setCurrentPage(1);
          }}
        >
          <option value="" className="bg-green-950">
            كل الأنواع
          </option>
          {types.map((t) => (
            <option key={t} value={t} className="bg-green-950">
              {t}
            </option>
          ))}
        </GlassSelect>

        {/* فلتر العام/الخاص */}
        <GlassSelect
          value={publicFilter || ""}
          onChange={(e) => {
            setPublicFilter(e.target.value || null);
            setCurrentPage(1);
          }}
        >
          <option value="" className="bg-green-950">
            الكل
          </option>
          <option value="yes" className="bg-green-950">
            عام
          </option>
          <option value="no" className="bg-green-950">
            خاص
          </option>
        </GlassSelect>

        {/* عداد النتائج */}
        <span className="text-white/25 text-xs mr-auto">
          {filteredData.length} نتيجة
        </span>
      </div>

      {/* الجدول أو رسالة الفراغ */}
      {paginatedData.length === 0 ? (
        <div className="text-center py-12 text-white/25 text-sm">
          لا توجد نتائج — حاول تغيير الفلاتر
        </div>
      ) : (
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[860px] table-fixed border-collapse">
            <thead>
              <tr className="border-b border-white/8">
                <th className={`${THEME.th} w-10`}>#</th>
                <th className={`${THEME.th} min-w-[130px]`}>الاسم</th>
                <th className={`${THEME.th} min-w-[130px]`}>الرقم التسلسلي</th>
                <th className={`${THEME.th} w-24`}>النوع</th>
                <th className={`${THEME.th} w-20`}>عام؟</th>
                <th className={`${THEME.th} w-28`}>الأصل</th>
                <th className={`${THEME.th} min-w-[120px]`}>الأبناء</th>
                <th className={`${THEME.th} min-w-[120px]`}>المجموعات</th>
                <th className={`${THEME.th} min-w-[120px]`}>المكوّنات</th>
              </tr>
            </thead>
            <tbody>
              {paginatedData.map((res, idx) => {
                const isActive = activeId === res.id;
                return (
                  <motion.tr
                    key={res.uuid}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: idx * 0.025 }}
                    onClick={() => {
                      setActiveId(isActive ? null : res.id);
                      onSelect?.(res);
                    }}
                    className={`border-b border-white/6 last:border-0 cursor-pointer
                                transition-colors duration-150
                                ${isActive ? "bg-green-500/8" : "hover:bg-white/4"}`}
                  >
                    <td className={THEME.td}>
                      <span className="text-white/25 text-xs font-mono">
                        {(currentPage - 1) * pageSize + idx + 1}
                      </span>
                    </td>
                    <td className={THEME.td}>
                      <span className="text-white/85 font-medium block truncate max-w-[120px]">
                        {res.name}
                      </span>
                    </td>
                    <td className={THEME.td}>
                      <span className="text-white/45 text-xs truncate block max-w-[100px]">
                        {res.uuid}
                      </span>
                    </td>
                    <td className={THEME.td}>
                      <TypeBadge type={res.types} />
                    </td>
                    <td className={THEME.td}>
                      <PublicBadge isPublic={res.is_public} />
                    </td>
                    <td className={THEME.td}>
                      <span className="text-white/45 text-xs truncate block max-w-[100px]">
                        {res.parent?.name || "—"}
                      </span>
                    </td>
                    <td className={THEME.td}>
                      <NamesCell
                        names={res.children?.map((c) => c.name) || []}
                      />
                    </td>
                    <td className={THEME.td}>
                      <NamesCell
                        names={res.groups?.map((g: Group) => g.name) || []}
                      />
                    </td>
                    <td className={THEME.td}>
                      <NamesCell names={flattenComponents(res.components)} />
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* الترقيم */}
      <TablePager
        page={currentPage}
        total={totalPages}
        onChange={(p) => {
          setCurrentPage(p);
        }}
      />
    </div>
  );
}