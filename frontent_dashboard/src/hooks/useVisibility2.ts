"use client";

// ─────────────────────────────────────────────────────────────
//  useVisibility.ts  (v3 — UUID-based)
//
//  مصدر الحقيقة الوحيد: allowed_resources من الباكند
//  مصفوفة UUIDs تُحدد بالضبط ما يراه كل مستخدم
//
//  منطق الفلترة (Bottom-Up):
//  • الورقة (صفحة بدون أبناء): تظهر إذا uuid موجود في allowed_resources
//  • الأب (قائمة): يظهر إذا ابن واحد على الأقل مرئي — بغض النظر عن uuid الأب
//  • Superuser: يرى كل شيء دائماً
// ─────────────────────────────────────────────────────────────

import { useAuth }  from "@/context/AuthContext";
import { MenuItem } from "../../public/config/data";

export function useVisibility() {
  const { user } = useAuth();

  const isSuperuser = user?.is_superuser ?? false;

  // مجموعة UUIDs المسموح بها (Set للبحث O(1))
  const allowedSet = new Set<string>(user?.allowed_resources ?? []);

  // ─────────────────────────────────────────────────────────
  //  isVisible
  //  تُستخدم فقط لعناصر الأوراق (بدون children)
  //  تفحص uuid العنصر مقابل allowed_resources
  // ─────────────────────────────────────────────────────────
  const isVisible = (item: MenuItem): boolean => {
    // Superuser يرى كل شيء
    if (isSuperuser) return true;

    // عنصر بدون uuid → مرئي للجميع (للتوافق مع القديم)
    if (!item.uuid) return true;

    return allowedSet.has(item.uuid);
  };

  // ─────────────────────────────────────────────────────────
  //  filterMenu — Bottom-Up
  //
  //  1. للأوراق: تحقق من uuid في allowed_resources
  //  2. للآباء: تحقق من أبنائهم أولاً — يظهر الأب إذا بقي ابن واحد
  // ─────────────────────────────────────────────────────────
  const filterMenu = (items: MenuItem[]): MenuItem[] => {
    const result: MenuItem[] = [];

    for (const item of items) {

      // ── عنصر له أبناء (قائمة / menu) ─────────────────────
      if (item.children && item.children.length > 0) {
        const visibleChildren = filterMenu(item.children);

        if (visibleChildren.length > 0) {
          // ابن واحد على الأقل مرئي → أضف الأب
          result.push({ ...item, children: visibleChildren });
        }
        // كل الأبناء مخفيون → تجاهل الأب

      // ── عنصر ورقة (صفحة) ──────────────────────────────────
      } else {
        if (isVisible(item)) {
          result.push(item);
        }
      }
    }

    return result;
  };

  return { isVisible, filterMenu };
}