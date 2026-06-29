"use client";

// ─────────────────────────────────────────────────────────────
//  useVisibility.ts
//
//  الإصلاح: منطق Bottom-Up لفلترة القوائم
//
//  القاعدة الجديدة:
//  • الأب يظهر إذا: له أبناء مرئية (بغض النظر عن visibility الأب)
//  • الأب يظهر إذا: مسموح له بـ visibility وليس له أبناء أصلاً
//  • الأب يختفي إذا: له أبناء لكن كلهم مخفيون
//
//  هذا يعني: لا تحتاج لتعيين visibility على الأب إذا
//  كنت تريده يظهر بناءً على أبنائه فقط
// ─────────────────────────────────────────────────────────────

import { useAuth }    from "@/context/AuthContext";
import { MenuItem }   from "../../public/config/data";

export function useVisibility() {
  const { user } = useAuth();

  // استخراج أسماء المجموعات بشكل آمن
  const userGroups: string[] = (user?.groups ?? [])
    .map((g: any) => {
      if (typeof g === "string") return g.toLowerCase();
      if (g && typeof g === "object" && "name" in g) return g.name.toLowerCase();
      return "";
    })
    .filter(Boolean);

  const isSuperuser = user?.is_superuser ?? false;

  // ─────────────────────────────────────────────────────────
  //  isVisible — هل هذا العنصر مرئي للمستخدم؟
  //  يفحص visibility فقط — لا يعلم شيئاً عن الأبناء
  // ─────────────────────────────────────────────────────────
  const isVisible = (visibility?: string | string[]): boolean => {
    // Superuser يرى كل شيء
    if (isSuperuser) return true;

    // بدون visibility → مرئي للجميع
    if (!visibility) return true;

    // مصفوفة → يكفي مجموعة واحدة (OR)
    if (Array.isArray(visibility)) {
      return visibility.some((v) => userGroups.includes(v.toLowerCase()));
    }

    // نص واحد
    return userGroups.includes(visibility.toLowerCase());
  };

  // ─────────────────────────────────────────────────────────
  //  filterMenu — الفلترة الشجرية Bottom-Up
  //
  //  الخوارزمية:
  //  1. صفّ الأبناء أولاً بشكل recursive
  //  2. قرر مصير الأب بناءً على:
  //     أ. إذا له أبناء → يظهر فقط إذا بقي ابن واحد على الأقل
  //        (لا نهتم بـ visibility الأب في هذه الحالة)
  //     ب. إذا ليس له أبناء → يظهر فقط إذا isVisible(أب.visibility)
  // ─────────────────────────────────────────────────────────
  const filterMenu = (items: MenuItem[]): MenuItem[] => {
    const result: MenuItem[] = [];

    for (const item of items) {

      // ── حالة 1: العنصر له أبناء ──────────────────────────
      if (item.children && item.children.length > 0) {

        // صفّ الأبناء أولاً
        const visibleChildren = filterMenu(item.children);

        if (visibleChildren.length > 0) {
          // ابن واحد على الأقل مرئي → أضف الأب مع أبنائه المرئيين
          // visibility الأب لا يهمنا هنا — الأبناء هم من يقرر
          result.push({ ...item, children: visibleChildren });
        }
        // إذا لا يوجد أبناء مرئيون → تجاهل الأب كلياً

      // ── حالة 2: العنصر بدون أبناء (ورقة شجرة) ───────────
      } else {
        if (isVisible(item.visibility)) {
          result.push(item);
        }
      }
    }

    return result;
  };

  return { isVisible, filterMenu };
}