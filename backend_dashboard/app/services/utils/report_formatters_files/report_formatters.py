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

# Helper function لتقليل تكرار الكود في بناء الكروت
def build_section(title: str, keys: List[str], row: Dict, highlights: List[str] = None):
    if not any(k in row for k in keys): return None
    return {
        "title": title,
        "cards": [
            {
                "label": k, 
                "value": str(row.get(k, 0)), 
                "highlight": k in (highlights or [])
            } for k in keys if k in row
        ]
    }
""" # 🧠 معالجات محددة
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
 """

# =========================================================================
# 1️⃣ DASH_CATEGORY_QUERY Formatter DCD.PY
# =========================================================================
@register_report("dg_dashboard")
async def format_dash_category(rows: List[Dict[str, Any]]):
    if not rows: return []
    row = rows[0]
    sections = []
    
    # سكشن 1 و 2 و 3 و 4 و 5 و 6 و 7 و 12 و 13 و 14 كلها تتبع هذا الاستعلام
    sections.append(build_section("مناداة المحبوسين", ["المتواجدين داخل المؤسسات","المتواجدين خارج المؤسسات-التحويل","العدد الإجمالي للمحبوسين","المفرج عنهم اليوم", "المودعين اليوم"], row))
    
    sections.append(build_section("الإيداع والإفراج خلال السنة الحالية", ["المودعين خلال السنة الحالية","المفرج عنهم خلال السنة الحالية","الفارق بين المودعين و المفرج عنهم","المودعين الحبس بعد العفو الأخير"], row, ["المودعين الحبس بعد العفو الأخير"]))
    
    sections.append(build_section("فئات المحبوسين", ['رجال','نساء','المودعات من الجهات العسكرية','أحداث ذكور','أحداث إناث','خطأ في هوية المحبوس'], row, ["المودعات من الجهات العسكرية"]))
    
    sections.append(build_section("وضعية المحبوسين", ['متهمين','حكم غير نهائي','حكم نهائي','لم يصنف'], row, ["لم يصنف"]))
    
    sections.append(build_section("جنسيات المحبوسين", ['الجزائر', 'أجانب', 'بدون جنسية', 'بدون صورة'], row, ["بدون صورة"]))
    
    sections.append(build_section("نـــــوع القضايـــــا", ['قضايا عادية','قضايا التخريب و الارهاب','بدون نوع قضية'], row, ["بدون نوع قضية"]))
    
    #sections.append(build_section("الزيــــارات عـــن بعـــــد", ["الزيارات عن بعد لهذه السنة",'الزيارات عن بعد لهذا الأسبوع'], row))
    
    #sections.append(build_section("الهــروب و الــوفــايــات", ['وفاة طبيعية لهذه السنة','وفاة طبيعية لهذا اليوم','الهروب لهذه السنة','وفاة بسب الإنتحار لهذه السنة','وفاة بسب الإنتحار لهذا اليوم','الهروب لهذا اليوم'], row, ['وفاة طبيعية لهذه السنة']))

    return [s for s in sections if s]

# =========================================================================
# 2️⃣ NEW_CONDITION_QUERY Formatter DRRSD
# =========================================================================
@register_report("NEW_CONDITION")
async def format_new_condition(rows: List[Dict[str, Any]]):
    if not rows: return []
    row = rows[0]
    sections = []
    
    sections.append(build_section("الإفـــراج المشروط قسم تطبيق العقــوبات", ['الملفات المفصول فيها امام ق.ت.ع','الملفات المقبولة امام ق.ت.ع','الملفات المرفوضة امام ق.ت.ع','المفرج عنهم امام ق.ت.ع','المفرج عنهم اليوم امام ق.ت.ع'], row, ['الملفات المقبولة امام ق.ت.ع','الملفات المرفوضة امام ق.ت.ع']))
    
    sections.append(build_section("الإفـــراج المشروط غرفة تطبيق العقــوبات", ['الملفات المفصول فيها امام غ.ت.ع','الملفات المقبولة امام غ.ت.ع','الملفات المرفوضة امام غ.ت.ع','المفرج عنهم امام غ.ت.ع','المفرج عنهم اليوم امام غ.ت.ع'], row, ['الملفات المقبولة امام غ.ت.ع','الملفات المرفوضة امام غ.ت.ع']))

    sections.append(build_section("الأجال و الاستئنافات و الطعون", ['اجال استئناف امام غ.ت.ع','استئناف امام غ.ت.ع','اجال الطعن امام المحكمة العليا','الطعن بالنقض امام المحكمة العليا','اجال الاستئناف المحبوس','استئناف المحبوس'], row))

    return [s for s in sections if s]

# =========================================================================
# 3️⃣ DATA2_QUERY Formatter (سنة 2025) DRRSD
# =========================================================================
@register_report("DATA2")
async def format_data2(rows: List[Dict[str, Any]]):
    if not rows: return []
    row = rows[0]
    keys = ["الإفراج المشروط","المفرج عنهم قسم/غرفة تطبيق العقوبات","الافراج المشروط لجنة تطبيق العقوبات","الحرية النصفية","إجازة الخروج","وفاة طبيعية","وفاة بسب الإنتحار","الهروب","الإيداع"]
    
    return [build_section("إحصـــائيــات عامة خـــلال سنة 2025", keys, row, ["وفاة طبيعية"])]

# =========================================================================
# 4️⃣ DATA3_QUERY Formatter (سنة 2024 و الإخلال) DRRSD
# =========================================================================
@register_report("DATA3")
async def format_data3(rows: List[Dict[str, Any]]):
    if not rows: return []
    row = rows[0]
    sections = []
    
    # قسم 16: إحصائيات 2024
    keys_2024 = ["24 الإفراج المشروط","24 الحرية النصفية","24 إجازة الخروج"," 24وفاة طبيعية","  24وفاة بسب الإنتحار"," 24الهروب"," 24 الإيداع"]
    sections.append(build_section("إحصـــائيــات عامة خـــلال سنة 2024", keys_2024, row, [" 24وفاة طبيعية"]))
    
    # قسم 17: الإخلال
    keys_violation = ["الإخلال","المودعين بمقرر الإلغاء","المودعين بقضية أخرى","لم تسجل لهم قضية الافراج المشروط"]
    sections.append(build_section("متــــابعـــة الإخلال بنظام الإفراج المشروط منذ سنة 2024", keys_violation, row, ["لم تسجل لهم قضية الافراج المشروط"]))

    return [s for s in sections if s]


@register_report("prison_population")
async def format_prison_population(rows: List[Dict[str, Any]]) -> Dict[str, Any]:
    return {
        "total": sum(r.get("count", 0) for r in rows),
        "regions": [dict(r) for r in rows],
    }

# يمكن إضافة عشرات التقارير بنفس الطريقة 👇
# @register_report("grievance_summary") ...
# @register_report("voting_results") ...
