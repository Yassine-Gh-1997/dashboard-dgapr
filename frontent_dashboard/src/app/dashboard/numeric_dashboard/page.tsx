import PivotViewClient from "@/components/PivotTableClient";

export default function NumericDashboardPage() {
  return (
    <div className="p-4" dir="rtl">
      <h1 className="text-2xl font-bold mb-4">توزيـــع عددي للمحبوسين بمخلف المعايير</h1>
      <PivotViewClient />
    </div>
  );
}
