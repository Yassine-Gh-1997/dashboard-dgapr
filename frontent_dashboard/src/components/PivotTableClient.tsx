"use client";

import React, { useEffect, useState, useRef } from "react";
import {
  PivotViewComponent,
  Inject,
  FieldList,
  GroupingBar,
  ExcelExport,
} from "@syncfusion/ej2-react-pivotview";
import {
  registerLicense,
  L10n,
  loadCldr,
  setCulture,
  setCurrencyCode,
} from "@syncfusion/ej2-base";
import * as numberingSystems from "cldr-data/supplemental/numberingSystems.json";
import * as arNumbers from "cldr-data/main/ar/numbers.json";
import * as arCaGregorian from "cldr-data/main/ar/ca-gregorian.json";
import * as arTimeZoneNames from "cldr-data/main/ar/timeZoneNames.json";
import * as weekData from "cldr-data/supplemental/weekData.json";
import { Loader2, Download } from "lucide-react";
import { getReport } from "@/lib/api/report";

// ✅ تسجيل مفتاح الترخيص
registerLicense(process.env.NEXT_PUBLIC_SYNCFUSION_LICENSE ?? "");

// 🧩 تحميل ملفات CSS الخاصة بـ Syncfusion
import "@syncfusion/ej2-base/styles/material.css";
import "@syncfusion/ej2-buttons/styles/material.css";
import "@syncfusion/ej2-dropdowns/styles/material.css";
import "@syncfusion/ej2-inputs/styles/material.css";
import "@syncfusion/ej2-navigations/styles/material.css";
import "@syncfusion/ej2-popups/styles/material.css";
import "@syncfusion/ej2-grids/styles/material.css";
import "@syncfusion/ej2-react-pivotview/styles/material.css";

// 🌍 إعداد اللغة والثقافة
loadCldr(numberingSystems, arNumbers, arCaGregorian, arTimeZoneNames, weekData);
setCulture("ar");
setCurrencyCode("DZD");

L10n.load({
  ar: {
    pivotview: {
      GrandTotal: "الإجمالي الكلي",
      Total: "المجموع",
      Sum: "المجموع",
      Count: "العدد",
      FieldList: "قائمة الحقول",
      Rows: "الصفوف",
      Columns: "الأعمدة",
      Values: "القيم",
      Filters: "المرشّحات",
      Collapse: "طيّ",
      Expand: "توسيع",
      Export: "تصدير Excel",
    },
  },
});

export default function PivotViewClient() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const pivotRef = useRef<PivotViewComponent>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await getReport("numeric_dashboard", { date: "2025-11-03" });
        setData(res?.rows || res || []);
      } catch (e) {
        console.error("❌ فشل في جلب البيانات:", e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const exportToExcel = () => {
    pivotRef.current?.excelExport();
  };

  if (loading)
    return (
      <div className="flex flex-col items-center justify-center h-96 bg-gradient-to-r from-blue-100 via-purple-100 to-pink-100 rounded-xl shadow-xl animate-fadeIn">
        <Loader2 className="animate-spin w-12 h-12 text-blue-500 mb-4" />

      </div>
    );

  return (
    <div className="p-6 bg-gradient-to-b from-white to-gray-50 rounded-2xl shadow-2xl border border-gray-100">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-3xl font-bold text-right text-gray-800 drop-shadow-sm">
        </h2>
        <button
          onClick={exportToExcel}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg shadow hover:bg-blue-700 transition"
        >
          <Download className="w-5 h-5" /> تصدير Excel
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-lg p-4 border border-gray-200">
       <PivotViewComponent
  id="PivotViewAR"
  ref={pivotRef}
  enableRtl={true}
  locale="ar"
  width="100%"
  height="650px"
  showFieldList={true}
  showGroupingBar={true}
  allowExcelExport={true}
  gridSettings={{
    columnWidth: 160,
    allowAutoResizing: true,
    selectionSettings: { mode: "Row" },
  }}
  dataSourceSettings={{
    dataSource: data,
    expandAll: true ,
    enableSorting: true,
    showSubTotals: true,          // ✅ إظهار المجاميع الجزئية العامة
    showRowSubTotals: true,       // ✅ للصفوف
    showColumnSubTotals: true,    // ✅ للأعمدة
    columns: [
      { name: "الجهة", caption: "الجهة" },
      { name: "المحكمة", caption: "المحكمة" },
    ],
    rows: [
      { name: "الرمز", caption: "الرمز" },
      { name: "القسم", caption: "القسم" },
    ],
    values: [
      { name: "عدد_المحبوسين", caption: "عدد المحبوسين" },
      { name: "عدد_المعوسين", caption: "عدد المعوسين" },
    ],
  }}
>
  <Inject services={[FieldList, GroupingBar, ExcelExport]} />
</PivotViewComponent>

      </div>
    </div>
  );
}
