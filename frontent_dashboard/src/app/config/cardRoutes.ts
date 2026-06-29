export interface CardRoute {
  key: string; // URL-safe slug → /dashboard/list/[key]
  apiRoute: string; // backend route path
  label: string; // must match EXACTLY the label string in dashboard_service.py
}

export const CARD_ROUTES: CardRoute[] = [
  // ── توزيع حسب النوع والعمر ──────────────────────────────────────────────
  {
    key: "femme_mil",
    apiRoute: "/viewes_tables/data/femme_mil",
    label: "المودعات من الجهات العسكرية", // ← exact match from gender_age_stats
  },
  {
    key: "not_front_photo",
    apiRoute: "/viewes_tables/data/not_front_photo",
    label: "بدون صورة",
  },
  {
    key: "not_case_type",
    apiRoute: "/viewes_tables/data/not_case_type",
    label: "بدون نوع قضية",
  },
  {
    key: "natural-death-year",
    apiRoute: "/viewes_tables/data/death_normal_current_year",
    label: "وفاة طبيعية لهذه السنة",
  },
  //new routes



  {
    key: "not_status",
    apiRoute: "/viewes_tables/data/not_status",
    label: "لم يصنف",
  },
  {
    key: "return_after_last_pardon",
    apiRoute: "/viewes_tables/data/return_after_last_pardon",
    label: "المودعين الحبس بعد العفو الأخير",
  },
  {
    key: "list_new_cond",
    apiRoute: "/viewes_tables/data/list_new_cond",
    label: "الملفات المقبولة امام ق.ت.ع",
  },
  {
    key: "list_new_cond_n",
    apiRoute: "/viewes_tables/data/list_new_cond_n",
    label: "الملفات المرفوضة امام ق.ت.ع",
  },
  {
    key: "list_new_cond_now",
    apiRoute: "/viewes_tables/data/list_new_cond_now",
    label: "المفرج عنهم اليوم امام ق.ت.ع",
  },
  {
    key: "list_new_cond1",
    apiRoute: "/viewes_tables/data/list_new_cond1",
    label: "الملفات المقبولة امام غ.ت.ع",
  },
  {
    key: "list_new_cond_n1",
    apiRoute: "/viewes_tables/data/list_new_cond_n1",
    label: "الملفات المرفوضة امام غ.ت.ع",
  },
  {
    key: "list_new_cond_now",
    apiRoute: "/viewes_tables/data/list_new_cond_now",
    label: "المفرج عنهم اليوم امام غ.ت.ع",
  },
  {
    key: "visit_year",
    apiRoute: "/viewes_tables/data/visit_year",
    label: "الزيارات عن بعد لهذه السنة",
  },
  {
    key: "visit_week",
    apiRoute: "/viewes_tables/data/visit_week",
    label: "الزيارات عن بعد لهذا الأسبوع",
  },
  {
    key: "vac_sup2",
    apiRoute: "/viewes_tables/data/vac_sup2",
    label: "إستفادة أكثر من مرة",
  },
  {
    key: "not_r_vac",
    apiRoute: "/viewes_tables/data/not_r_vac",
    label: "عدم الرجوع من الإجازة لهذه السنة",
  },
  {
    key: "r_a_c",
    apiRoute: "/viewes_tables/data/r_a_c",
    label: "المودعين الحبس خلال الإجازة",
  },
  {
    key: "revoking_parole",
    apiRoute: "/viewes_tables/data/revoking_parole",
    label: "إلغاء الإفراج المشروط",
  },
  {
    key: "death_normal_prec_year",
    apiRoute: "/viewes_tables/data/death_normal_prec_year",
    label: "وفاة طبيعية",
  },

  // ── Add the rest below as you get their API routes ───────────────────────
  // Copy the label EXACTLY as written in dashboard_service.py

  // إحصائيات رئيسية
  // { key: "inside-inmates",      apiRoute: "/...", label: "المتواجدين داخل المؤسسات" },
  // { key: "transfers",           apiRoute: "/...", label: "المتواجدين خارج المؤسسات-التحويل" },
  // { key: "total-inmates",       apiRoute: "/...", label: "العدد الإجمالي للمحبوسين" },
  // { key: "deposited-year",      apiRoute: "/...", label: "المودعين خلال السنة الحالية" },
  // { key: "released-year",       apiRoute: "/...", label: "المفرج عنهم خلال السنة الحالية" },
  // { key: "diff-deposited",      apiRoute: "/...", label: "الفارق بين المودعين و المفرج عنهم" },
  // { key: "released-today",      apiRoute: "/...", label: "المفرج عنهم اليوم" },
  // { key: "deposited-today",     apiRoute: "/...", label: "المودعين اليوم" },

  // توزيع حسب النوع والعمر
  // { key: "men",                 apiRoute: "/...", label: "رجال" },
  // { key: "women",               apiRoute: "/...", label: "نساء" },
  // { key: "juvenile-male",       apiRoute: "/...", label: "أحداث ذكور" },
  // { key: "juvenile-female",     apiRoute: "/...", label: "أحداث إناث" },
  // { key: "identity-error",      apiRoute: "/...", label: "خطأ في هوية المحبوس" },

  // الوضعية القانونية
  // { key: "accused",             apiRoute: "/...", label: "متهمين" },
  // { key: "non-final-verdict",   apiRoute: "/...", label: "حكم غير نهائي" },
  // { key: "final-verdict",       apiRoute: "/...", label: "حكم نهائي" },
  // { key: "unclassified",        apiRoute: "/...", label: "لم يصنف" },

  // الجنسية
  // { key: "algerian",            apiRoute: "/...", label: "الجزائر" },
  // { key: "foreign",             apiRoute: "/...", label: "أجانب" },
  // { key: "stateless",           apiRoute: "/...", label: "بدون جنسية" },
  //{ key: "no-photo", apiRoute: "/...", label: "بدون صورة" },

  // نوع القضية
  // { key: "normal-cases",        apiRoute: "/...", label: "قضايا عادية" },
  // { key: "terrorism-cases",     apiRoute: "/...", label: "قضايا التخريب و الارهاب" },
  // { key: "no-case-type",        apiRoute: "/...", label: "بدون نوع قضية" },

  // الإفراج المشروط والإخلال
  // { key: "parole-year",         apiRoute: "/...", label: "الافراج المشروط لهذه السنة" },
  // { key: "parole-today",        apiRoute: "/...", label: "الافراج المشروط لهذا اليوم" },
  // { key: "violation",           apiRoute: "/...", label: "الإخلال" },
  // { key: "cancel-order",        apiRoute: "/...", label: "المودعين بمقرر الإلغاء" },
  // { key: "other-case",          apiRoute: "/...", label: "المودعين بقضية أخرى" },
  // { key: "no-parole-case",      apiRoute: "/...", label: "لم تسجل لهم قضية الافراج المشروط" },

  // الوفيات
  // { key: "natural-death-year",  apiRoute: "/...", label: "وفاة طبيعية لهذه السنة" },
  // { key: "suicide-year",        apiRoute: "/...", label: "وفاة بسب الإنتحار لهذه السنة" },
  // { key: "natural-death-today", apiRoute: "/...", label: "وفاة طبيعية لهذا اليوم" },
  // { key: "suicide-today",       apiRoute: "/...", label: "وفاة بسب الإنتحار لهذا اليوم" },

  // الهروب
  // { key: "escape-year",         apiRoute: "/...", label: "الهروب لهذه السنة" },
  // { key: "escape-today",        apiRoute: "/...", label: "الهروب لهذا اليوم" },

  // إجازات الخروج
  // { key: "vacation-year",       apiRoute: "/...", label: "م.من اجازة خروج لهذه السنة" },
  // { key: "vacation-today",      apiRoute: "/...", label: "م.من اجازة خروج لهذا اليوم" },
  // { key: "multi-vacation",      apiRoute: "/...", label: "إستفادة أكثر من مرة" },
  // { key: "no-return",           apiRoute: "/...", label: "عدم الرجوع من الإجازة لهذه السنة" },
  // { key: "on-vacation",         apiRoute: "/...", label: "المتواجدون في اجازة حاليا" },
  // { key: "jailed-on-vacation",  apiRoute: "/...", label: "المودعين الحبس خلال الإجازة" },

  // الزيارات عن بعد
  // { key: "remote-visits-year",  apiRoute: "/...", label: "الزيارات عن بعد لهذه السنة" },
  // { key: "remote-visits-week",  apiRoute: "/...", label: "الزيارات عن بعد لهذا الأسبوع" },

  // الحرية النصفية
  // { key: "half-liberty-today",  apiRoute: "/...", label: "م.من الحرية النصفية لهذا اليوم" },
  // { key: "half-liberty-year",   apiRoute: "/...", label: "م.من الحرية النصفية لهذه السنة" },
];

export function getRouteByLabel(label: string): CardRoute | undefined {
  return CARD_ROUTES.find((r) => r.label === label);
}

export function getRouteByKey(key: string): CardRoute | undefined {
  return CARD_ROUTES.find((r) => r.key === key);
}
