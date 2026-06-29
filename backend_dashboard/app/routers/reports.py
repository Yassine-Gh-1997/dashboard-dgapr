# backend_dashboard/app/api/routes/reports_router.py
import logging
from fastapi import APIRouter, HTTPException, Depends, Request
from fastapi.responses import JSONResponse
from typing import Dict, Any, List, Optional
from pydantic import BaseModel
import asyncio
import orjson

import app.services.utils.report_formatters_files as report_formatters
from app.services.crud.dependencies import require_permission

router = APIRouter(prefix="/reports", tags=["Reports"])


# =========================================================
# 🧩 Pydantic models
# =========================================================
class BatchReportItem(BaseModel):
    name: str
    params: Optional[Dict[str, Any]] = None


class BatchRequest(BaseModel):
    reports: List[BatchReportItem]


# =========================================================
# 🧩 Helper: query parameters
# =========================================================
async def get_query_params(request: Request) -> Dict[str, Any]:
    params = {k: v for k, v in request.query_params.items() if k != "name"}
    return params if params else {}


# =========================================================
# 🧩 Helper: قراءة StreamingResponse واسترجاع raw bytes
# =========================================================
async def read_stream(response) -> bytes:
    """
    يقرأ StreamingResponse ويجمع كل الـ chunks في bytes واحدة.
    stream_cache_or_lazy_refresh دائماً ترجع raw rows —
    هذه الدالة فقط تجمع الـ bytes، لا تفسّرها.
    """
    chunks = []
    async for chunk in response.body_iterator:
        chunks.append(chunk if isinstance(chunk, bytes) else chunk.encode())
    return b"".join(chunks)


# =========================================================
# 🧩 Helper: تطبيق الـ formatter على البيانات الخام
# =========================================================
async def apply_formatter(name: str, data: Any) -> Any:
    """
    ⚠️  هذه الدالة هي النقطة الوحيدة التي يحدث فيها التنسيق في كل الـ router.
    تستقبل دائماً raw rows (list of dicts) وترجع البيانات المنسقة.
    إذا لم يوجد formatter للتقرير ترجع البيانات كما هي.
    """
    formatter = report_formatters.REPORT_FORMATTERS.get(name)
    if formatter:
        return await formatter(data)
    return data


# =========================================================
# 🧩 Single report endpoint
# =========================================================
@router.get(
    "/{name}",
    summary="📊 Get cached or live report data",
    dependencies=[Depends(require_permission)]
)
async def get_report(
    name: str,
    request: Request,
    q: Dict[str, Any] = Depends(get_query_params)
):
    try:
        query_service = request.app.state.query_service
        params = q if q else None
        logging.info(f"[API] Fetching report '{name}' with params: {params or '{}'}")

        # ✅ stream_cache_or_lazy_refresh ترجع دائماً StreamingResponse تحتوي raw rows
        response = await query_service.get_report(name, params=params)

        # ✅ نقرأ الـ stream ونحوّله إلى bytes
        raw_bytes = await read_stream(response)

        # ✅ نحوّل الـ bytes إلى Python object (list of dicts دائماً)
        data = orjson.loads(raw_bytes)

        # ✅ نطبّق الـ formatter هنا — مرة واحدة فقط
        data = await apply_formatter(name, data)

        return JSONResponse(content=data)

    except ValueError as e:
        logging.error(f"[NOT FOUND] Report '{name}' not found: {e}")
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        logging.exception(f"[SERVER ERROR] {e}")
        raise HTTPException(status_code=500, detail=f"Error fetching report: {e}")


# =========================================================
# 🧩 Batch reports endpoint
# =========================================================
@router.post("/batch", summary="📊 Get multiple reports using prewarm cache for max speed")
async def get_batch_reports(request: Request, body: BatchRequest) -> Dict[str, Any]:
    query_service = request.app.state.query_service
    redis_client = getattr(query_service, "redis_client", None)

    async def fetch_report(item: BatchReportItem):
        name = item.name
        params = item.params or {}
        cfg = query_service.queries.get(name)

        if not cfg:
            return name, {"error": f"Report '{name}' not found"}

        cache_key = query_service.make_dynamic_cache_key(
            cfg.cache_key, params
        ) if cfg.enable_cache else None

        max_retries = 3
        attempt = 0

        while attempt < max_retries:
            attempt += 1
            try:
                # 1️⃣ جرب Redis أولاً
                if redis_client and cache_key:
                    cached = await redis_client.get(cache_key)
                    if cached:
                        # ✅ Redis يحتوي دائماً raw rows بعد تعديل stream_cache
                        # لا حاجة لـ isinstance check — نطبّق الـ formatter مباشرة
                        data = orjson.loads(query_service.decompress_bytes(cached))
                        data = await apply_formatter(name, data)
                        return name, data

                # 2️⃣ مفيش في Redis → نجيب عن طريق get_report
                # get_report يرجع StreamingResponse تحتوي raw rows
                response = await query_service.get_report(name, params=params)
                raw_bytes = await read_stream(response)
                data = orjson.loads(raw_bytes)

                # ✅ نطبّق الـ formatter هنا — مرة واحدة فقط
                data = await apply_formatter(name, data)

                return name, data

            except Exception as e:
                logging.warning(f"[BATCH RETRY] {name} attempt {attempt}/{max_retries}: {e}")
                await asyncio.sleep(2)

        return name, {"error": f"Failed after {max_retries} attempts"}

    results = await asyncio.gather(*(fetch_report(item) for item in body.reports))
    return {k: v for k, v in results}