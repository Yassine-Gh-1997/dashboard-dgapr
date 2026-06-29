# app/services/utils/report_formatters_files/__init__.py
from .DCD_formatters import FORMATTERS as DCD_map
from .DRRSD_formatters import FORMATTERS as DRRSD_map


# تجميع كل القواميس
REPORT_FORMATTERS = {
    **DCD_map,
    **DRRSD_map,
}