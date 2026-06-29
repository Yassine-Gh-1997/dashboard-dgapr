from typing import Any, List, Dict
import logging
from datetime import date

# بداية السنة الحالية
start_date = date(date.today().year, 1, 1)
# التاريخ الحالي
end_date = date.today()

# الفرق بالأيام
days_diff = (end_date - start_date).days

# تحويل الأيام إلى أشهر تقريبية
months_count = days_diff / 30.44  # متوسط الأيام في الشهر

print("عدد الأشهر (بما فيها الأيام الجزئية):", round(months_count, 2))

# 🧩 Registry
REPORT_FORMATTERS = {}

def register_report(name: str):
    """Decorator لتسجيل دالة معالجة حسب اسم التقرير."""
    def decorator(func):
        REPORT_FORMATTERS[name] = func
        return func
    return decorator

# 🧠 معالجات محددة
@register_report("dg_dashboard")
async def format_dg_dashboard(rows: List[Dict[str, Any]]) -> Dict[str, Any]:
    logging.info(f"[FORMATTER] Received rows for dg_dashboard: {rows}")
    if not rows:
        return {"general": {}, "gender": {}}

    row = dict(rows[0])

    deposits = row.get("المودعين خلال السنة الحالية") or 0
    released = row.get("المفرج عنهم خلال السنة الحالية") or 0

    m_deposit = round(deposits / months_count, 0)
    m_out = round(released / months_count, 0)
    min_h=row.get("أحداث إناث") or 0
    min_f=row.get("أحداث إناث") or 0
    min_hf=min_h+min_f
    a=row.get("المتواجدين داخل المؤسسات") or 0
    overcrowdin_rate=round((a-2300)/100,2)

    formatted = {
        "إحصائيات عامة حول تعداد المحبوسين": {
            "المتواجدين داخل المؤسسات": row.get("المتواجدين داخل المؤسسات") or 0,
            "المتواجدين خارج المؤسسات-التحويل": row.get("المتواجدين خارج المؤسسات-التحويل") or 0,
            "العدد الإجمالي للمحبوسين": row.get("العدد الإجمالي للمحبوسين") or 0,
            "المودعين خلال السنة الحالية": deposits,
            "المودعات من الجهات العسكرية": row.get("المودعات من الجهات العسكرية") or 0,
            "المفرج عنهم خلال السنة الحالية": released,
            "الفارق بين الإيداع و الإفراج": deposits - released,
            "معدل الإيداع شهريا": m_deposit,
            "معدل الإفراج شهريا": m_out,
            "الفارق الشهري بين الإيداع و الإفراج": m_deposit - m_out,
        },
        "توزيع حسب الجنس و الفئة": {
            "رجال": row.get("رجال") or 0,
            "نساء": row.get("نساء") or 0,
            "الأحداث": min_hf,
            "أحداث إناث": min_f,
            "أحداث ذكور": min_h,

        },
        "حسب وضعية المحبوس": {
            "متهمين": row.get("متهمين") or 0,
            "حكم غير نهائي": row.get("حكم غير نهائي") or 0,
            "حكم غير نهائي": row.get("حكم غير نهائي") or 0,
            "حكم نهائي": row.get("حكم نهائي") or 0,

        },

        "حسب الجنسية": {
            "الجزائر": row.get("الجزائر") or 0,
            "أجانب": row.get("أجانب") or 0,
            },
        "حسب نوع القضية": {
            "قضايا عادية": row.get("قضايا عادية") or 0,
            "قضايا التخريب و الارهاب": row.get("قضايا التخريب و الارهاب") or 0,
        },
        "التحذيرات": {
            "بدون صورة": row.get("بدون صورة") or 0,
            "بدون نوع قضية": row.get("بدون نوع قضية") or 0,
            "بدون جنسية": row.get("بدون جنسية") or 0,
            "لم يصنف": row.get("لم يصنف") or 0,
            "البالغين سن الرشد اليوم": row.get("البالغين سن الرشد اليوم") or 0,
            "خطأ في هوية المحبوس": row.get("خطأ في هوية المحبوس") or 0,
            "نسبة الاكتظاظ": overcrowdin_rate or 0,

        },
    }

    logging.info(f"[FORMATTER] Returning formatted: {formatted}")
    return formatted

@register_report("prison_population")
async def format_prison_population(rows: List[Dict[str, Any]]) -> Dict[str, Any]:
    return {
        "total": sum(r.get("count", 0) for r in rows),
        "regions": [dict(r) for r in rows],
    }

# يمكن إضافة عشرات التقارير بنفس الطريقة 👇
# @register_report("grievance_summary") ...
# @register_report("voting_results") ...
