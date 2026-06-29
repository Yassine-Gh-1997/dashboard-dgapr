// src/hooks/useUserResources.ts
import { useState, useEffect } from "react";

export interface ResourceItem {
  name: string;
  path: string;
  order?: number;
}

type PermissionsMap = Record<string, boolean>;

export const useUserResources = () => {
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [permissions, setPermissions] = useState<PermissionsMap>({});

  useEffect(() => {
    let isMounted = true;

    const fetchResources = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch("/api/resources");
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

        const data = await response.json();
        const res: ResourceItem[] = data.resources || [];

        if (isMounted) {
          setResources(res);

          // إنشاء خريطة الصلاحيات
          const allowedNames = res.map(r => r.name);
          const perms: PermissionsMap = {};
          res.forEach(r => {
            perms[r.name] = allowedNames.includes("*") || allowedNames.includes(r.name);
          });
          perms["*"] = allowedNames.includes("*"); // إذا كان لديه صلاحية كاملة
          setPermissions(perms);
        }
      } catch (err: any) {
        if (isMounted) setError(err.message || "Unknown error");
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchResources();

    return () => { isMounted = false; };
  }, []);

  /**
   * تحقق من الصلاحية لأي مورد أو مجموعة موارد
   * @param names اسم المورد أو مصفوفة أسماء الموارد
   */
  const hasAccess = (names: string | string[]) => {
    if (!names) return false;
    if (!Array.isArray(names)) names = [names];
    return names.some(name => permissions[name] || permissions["*"]);
  };

  return { resources, loading, error, hasAccess };
};
