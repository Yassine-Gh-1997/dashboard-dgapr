# app/services/utils/report_formatters_files/base.py
from typing import List, Dict, Any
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