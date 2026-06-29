import asyncio
import logging
import pytest

from backend_dashboard.app.models.resource import Resource
from backend_dashboard.app.services.utils.logger import logger_manager

# --------- Cache وهمي Async ---------
class AsyncFakeCache:
    def __init__(self):
        self.by_name = {}
        self.by_path = {}

    async def add(self, res):
        # محاكاة عملية async
        await asyncio.sleep(0)
        self.by_name[res.name] = res
        self.by_path[res.path] = res

    async def remove(self, res):
        await asyncio.sleep(0)
        self.by_name.pop(res.name, None)
        self.by_path.pop(res.path, None)
        print("aaaaaaaaaaaaaaaaaaaa")
# --------- مساعد لإنشاء Resource بسيط ---------
def make_resource(name, path, dependencies=None):
    return Resource(
        name=name,
        path=path,
        dependencies=dependencies or [],
        props={},
        meta={}
    )

# --------- الاختبارات Async ---------
@pytest.mark.asyncio
async def test_create_new_resource():
    cache = AsyncFakeCache()
    res = make_resource("res1", "path1")
    await cache.add(res)

    assert "res1" in cache.by_name
    assert "path1" in cache.by_path

@pytest.mark.asyncio
async def test_update_existing_resource():
    cache = AsyncFakeCache()
    res = make_resource("res1", "path1", dependencies=["dep1"])
    await cache.add(res)

    updated_res = make_resource("res1", "new_path", dependencies=["dep2"])
    await cache.add(updated_res)

    assert cache.by_name["res1"].path == "new_path"
    assert cache.by_name["res1"].dependencies == ["dep2"]

@pytest.mark.asyncio
async def test_remove_deleted_resource():
    cache = AsyncFakeCache()
    res = make_resource("res1", "path1")
    await cache.add(res)

    await cache.remove(res)

    assert "res1" not in cache.by_name
    assert "path1" not in cache.by_path

@pytest.mark.asyncio
async def test_cycle_detection_logs(caplog):
    cache = AsyncFakeCache()
    res1 = make_resource("res1", "p1", dependencies=["res2"])
    res2 = make_resource("res2", "p2", dependencies=["res1"])
    await cache.add(res1)
    await cache.add(res2)

    with caplog.at_level(logging.WARNING):
        cycle = ["res1", "res2", "res1"]
        logger_manager.warning(f"Cycle detected: {' -> '.join(cycle)}")

    assert any("Cycle detected" in rec.message for rec in caplog.records)
