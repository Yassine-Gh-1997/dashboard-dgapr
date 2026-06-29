# app/services/utils/report_formatters_files/DCD_formatters.py
from datetime import date
from typing import Any, Dict, List
import logging
from .base import build_section

# بداية السنة الحالية
start_date = date(date.today().year, 1, 1)
# التاريخ الحالي
end_date = date.today()

# الفرق بالأيام
days_diff = (end_date - start_date).days

# تحويل الأيام إلى أشهر تقريبية
months_count = days_diff / 30.44  # متوسط الأيام في الشهر

print("عدد الأشهر (بما فيها الأيام الجزئية):", round(months_count, 2))
# =========================================================================
# 1️⃣ DASH_CATEGORY_QUERY Formatter DCD.PY
# =========================================================================
""" async def format_dash_category(rows: List[Dict[str, Any]]):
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
 """
async def format_dg_dashboard(rows: List[Dict[str, Any]]) -> Dict[str, Any]:
    logging.info(f"[FORMATTER] Received rows for dg_dashboard: {rows}")
    if not rows:
        return {"general": {}, "gender": {}}

    row = dict(rows[0])

    deposits = row.get("المودعين خلال السنة الحالية") or 0
    released = row.get("المفرج عنهم خلال السنة الحالية") or 0

    m_deposit = round(deposits / months_count, 0)
    m_out = round(released / months_count, 0)
    min_h=row.get("أحداث ذكور") or 0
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
# =========================================================================
# 1️⃣ VIEW TABLES QUERY Formatter DCD.PY
# =========================================================================   
async def views_tables_formatter(data: list) -> list:
    """
    منسق مستخلص لمعالجة التواريخ وتحويلها إلى صيغة ISO 
    لضمان قبولها في JSON والكاش (Redis)
    """
    # التأكد من أن البيانات قادمة على شكل قائمة من القواميس
    if not isinstance(data, list):
        data = [data] if data else []

    final_data = []
    for row in data:
        # تحويل السجل إلى قاموس (Dict) لمعالجته
        item = dict(row) if not isinstance(row, dict) else row.copy()
        
        # حلقة فحص الحقول ومعالجة التواريخ المستخلصة من السيرفيس
        for key, value in item.items():
            if hasattr(value, 'isoformat'):
                item[key] = value.isoformat()
                
        final_data.append(item)
        
    return final_data

FORMATTERS = {
    "dg_dashboard": format_dg_dashboard,
    "return_after_last_pardon": views_tables_formatter,
    "femme_mil": views_tables_formatter,
    "not_status": views_tables_formatter,
    "not_front_photo": views_tables_formatter,
    "not_case_type": views_tables_formatter,
    "list_new_cond": views_tables_formatter,
    "list_new_cond_n": views_tables_formatter,
    "list_new_cond_now": views_tables_formatter,
    "list_new_cond1": views_tables_formatter,
    "list_new_cond_n1": views_tables_formatter,
    "visit_year": views_tables_formatter,
    "visit_week": views_tables_formatter,
    "death_normal_current_year": views_tables_formatter,
    "vac_sup2": views_tables_formatter,
    "not_r_vac": views_tables_formatter
}