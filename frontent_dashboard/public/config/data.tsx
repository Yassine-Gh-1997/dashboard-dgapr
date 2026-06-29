import {
  Shield,
  LayoutDashboard,
  TrendingUp,
  BookOpen,
  Users,
  Settings,
  DollarSign,
  ChartNoAxesCombined,
  BookCopy,
  UserStar,
  BookUser,
  LaptopMinimalCheck,
  Hotel,
  Banknote,
  BrickWallShield,
  ShieldOff,
  Blocks,
  FolderSearch,
} from "lucide-react";
import { LucideIcon } from "lucide-react";

export type MenuItem = {
  titleKey:   string;
  uuid?:      string;          // ← UUID من قاعدة البيانات (للصفحات فقط)
  path?:      string;
  icon?:      LucideIcon;
  visibility?: string | string[]; // نبقيها للتوافق مع الكود القديم (اختيارية)
  children?:  MenuItem[];
};

// ─────────────────────────────────────────────────────────────
//  MENU_DATA
//  كل عنصر له uuid مطابق للـ INSERT في قاعدة البيانات
//  عناصر الأب (menu) بدون uuid — تظهر إذا ظهر ابن واحد
//  عناصر الأبناء (page) لها uuid — الباكند يحدد من يراها
// ─────────────────────────────────────────────────────────────
export const MENU_DATA: MenuItem[] = [
  // ══════════════════════════════════════════
  //  1. الاحتجاز
  // ══════════════════════════════════════════
  {
    titleKey: "nav.detention",
    icon: Shield,
    // id=1 في DB — menu أب، بدون uuid (يظهر إذا ظهر ابن)
    children: [
      {
        titleKey: "nav.detentionDashboard",
        uuid: "be16c0f4-beab-4f34-a959-a295c8ffdd14",   // ← ضع uuid الفعلي من DB للصف id=2
        path: "/dashboard/dg",
        icon: LayoutDashboard,
      },
      {
        titleKey: "nav.detentionStats",
        uuid: "3cc2f81f-13b3-4b1a-935e-5536bad321ea",   // id=3
        path: "/stats",
        icon: TrendingUp,
      },
    ],
  },

  // ══════════════════════════════════════════
  //  2. البحث
  // ══════════════════════════════════════════
  {
    titleKey: "nav.research",
    icon: BookOpen,
    children: [
      {
        titleKey: "nav.training_employment",
        uuid: "bfd5b50b-10c4-4d3f-8f97-36de04f76efc",   // id=5
        path: "/dashboard/pages/sdfe",
        icon: BookOpen,
      },
      {
        titleKey: "nav.social_reintegration",
        uuid: "b3c5024f-9281-46bd-8d37-10496c65a50a",   // id=6
        path: "/dashboard/pages/sdrs",
        icon: Blocks,
      },
      {
        titleKey: "nav.statistics",
        uuid: "60e34600-fc7b-4645-9523-52ab3913cc83",   // id=7
        path: "/dashboard/pages/statistique/different_standard_page",
        icon: ChartNoAxesCombined,
      },
      {
        titleKey: "nav.penal_research",
        uuid: "ca672f0e-49ec-435c-8b42-e1be8cc749c2",   // id=8
        path: "/dashboard/pages/penal",
        icon: FolderSearch,
      },
    ],
  },

  // ══════════════════════════════════════════
  //  3. الأمن
  // ══════════════════════════════════════════
  {
    titleKey: "nav.security",
    icon: Shield,
    children: [
      {
        titleKey: "nav.internal_security",
        uuid: "89522e4d-f051-4820-9b5f-b5dcff8e11fa",  // id=10
        path: "/security/prisons",
        icon: BrickWallShield,
      },
      {
        titleKey: "nav.prevention_information",
        uuid: "85b1771f-e71b-4d0a-a9eb-291b91cf35de",  // id=11
        path: "/security/equipment",
        icon: ShieldOff,
      },
    ],
  },

  // ══════════════════════════════════════════
  //  4. المالية
  // ══════════════════════════════════════════
  {
    titleKey: "nav.finance",
    icon: DollarSign,
    children: [
      {
        titleKey: "nav.it_department",
        uuid: "969792e0-2659-4822-bda2-2a661b9543e4",  // id=13
        path: "/finance/budget",
        icon: LaptopMinimalCheck,
      },
      {
        titleKey: "nav.infrastructure",
        uuid: "10151732-865a-40d9-b3bd-70e52af7552a",  // id=14
        path: "/finance/purchase",
        icon: Hotel,
      },
      {
        titleKey: "nav.budget_accounting",
        uuid: "0468abcf-d442-479e-a1f5-715c0dae776d",  // id=15
        path: "/finance/purchase",
        icon: Banknote,
      },
    ],
  },

  // ══════════════════════════════════════════
  //  5. الموارد البشرية
  // ══════════════════════════════════════════
  {
    titleKey: "nav.hr",
    icon: Users,
    children: [
      {
        titleKey: "nav.social_activity",
        uuid: "e794d4e6-fbca-4f3c-b82a-4f951232d5f6",  // id=17
        path: "/hr/employees",
        icon: BookUser,
      },
      {
        titleKey: "nav.employee_management",
        uuid: "0cf0b7b0-9e53-405b-89ae-7f1603efc034",  // id=18
        path: "/hr/recruitment",
        icon: UserStar,
      },
      {
        titleKey: "nav.recruitment_training",
        uuid: "8ce74d4a-eb85-4f89-8733-09629f127b0e",  // id=19
        path: "/hr/recruitment",
        icon: BookCopy,
      },
    ],
  },

  // ══════════════════════════════════════════
  //  6. الإعدادات
  // ══════════════════════════════════════════
  {
    titleKey: "nav.settings",
    icon: Settings,
    children: [
      {
        // settingsSystem — menu داخلي، بدون uuid (يظهر إذا ظهر ابن)
        titleKey: "nav.settingsSystem",
        icon: Settings,
        children: [
          {
            titleKey: "nav.settingsUsers",
            uuid: "8290f663-79ff-4c4a-95ca-647cb0b20eff",  // id=22
            path: "/dashboard/users",
            icon: Users,
          },
          {
            titleKey: "nav.settingsResources",
            uuid: "7589bb5b-cd76-476f-8b11-22a0cb968f70",  // id=23
            path: "/dashboard/resources",
            icon: BookOpen,
          },
          {
            titleKey: "nav.settingsGroups",
            uuid: "5baa0a40-bea2-43b0-8396-63aa9ccd89f6",  // id=24
            path: "/dashboard/groups",
            icon: Users,
          },
          {
            titleKey: "nav.settingsDatabases",
            uuid: "1d61d3d3-deaa-4b6f-895e-f08f5fca1d27",  // id=25
            path: "/dashboard/databases",
            icon: Shield,
          },
          {
            titleKey: "nav.settingsPermissions",
            uuid: "4b230bca-13e5-4913-8331-5f084fca57aa",  // id=26
            path: "/dashboard/permissions",
            icon: Shield,
          },
        ],
      },
      {
        titleKey: "nav.settingsManage",
        uuid: "20104c7d-3928-4e50-906b-d849f93424b0",      // id=27
        path: "/dashboard/permissions",
        icon: Shield,
      },
    ],
  },
];