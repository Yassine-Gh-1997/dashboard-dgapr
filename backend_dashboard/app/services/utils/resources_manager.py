# sync_resources_saas_dto.py (Single-file, DTO-driven, async, enterprise-ready)
from __future__ import annotations
import asyncio
import json
import logging
import time
import html
import re
import uuid
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional, Set, Tuple, Deque,Type
from collections import deque, defaultdict
from hashlib import md5
from sqlalchemy.orm import selectinload

from sqlalchemy import select, and_
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.ext.asyncio import AsyncSession

from watchfiles import awatch

# Project-specific imports (adjust to your project layout)
from app.services.utils.logger import logger_manager
from app.config import get_settings
from app.models.resource import Group, Resource, resource_page_rel, group_resource 
from app.services.utils.user_service import pwd_context

# -------------------- Settings & Globals --------------------
settings = get_settings()
ResourceSyncSettings = getattr(settings, "RESOURCE_SYNC", {}) or {}

MAX_FILE_SIZE_MB = int(getattr(ResourceSyncSettings, "max_file_size_mb", 20))
CHUNK_SIZE = max(1, int(getattr(ResourceSyncSettings, "chunk_size", 200)))
WATCH_POLL_INTERVAL = float(getattr(ResourceSyncSettings, "watch_poll_interval_sec", 1.0))
RATE_LIMIT_INTERVAL = float(getattr(ResourceSyncSettings, "rate_limit_sec", 0.5))
MAX_BATCH_COMMIT = int(getattr(ResourceSyncSettings, "max_batch_commit", 500))
MAX_OPS_PER_INTERVAL = int(getattr(ResourceSyncSettings, "max_ops_per_interval", 25))
DB_SNAPSHOT_FILENAME = str(getattr(ResourceSyncSettings, "db_snapshot_filename", "db_snapshot.json"))
DATA_DIR = Path(getattr(ResourceSyncSettings, "data_dir", "."))

pylogger = logging.getLogger("sync_resources_saas_dto")
pylogger.setLevel(logging.INFO)

metrics: Dict[str, Any] = defaultdict(int)

def safe_now() -> float:
    return time.time()

# -------------------- Sanitizer --------------------
class Sanitizer:
    SUSPICIOUS_PATTERNS = [
        r"(__import__|eval\(|exec\(|os\.system|subprocess|socket\.|open\()",
        r"(javascript:|data:text\/html)",
        r"(<script\b|</script>)",
    ]
    MAX_FIELD_LEN = 2000

    @classmethod
    def sanitize(cls, value: Any) -> str:
        if value is None:
            return ""
        s = str(value)
        s = html.escape(s)
        s = re.sub(r"[\x00-\x08\x0b-\x0c\x0e-\x1f]", "", s)
        s = re.sub(r"\s+", " ", s).strip()
        if len(s) > cls.MAX_FIELD_LEN:
            s = s[:cls.MAX_FIELD_LEN]
        for patt in cls.SUSPICIOUS_PATTERNS:
            s = re.sub(patt, "", s, flags=re.IGNORECASE)
        return s

    @classmethod
    def looks_suspicious_file(cls, payload: str) -> bool:
        low = payload.lower()
        for patt in cls.SUSPICIOUS_PATTERNS:
            if re.search(patt, low):
                return True
        if any(len(line) > 10_000 for line in payload.splitlines()):
            return True
        return False

# -------------------- Hash Helpers --------------------
def file_hash_text(text: str) -> str:
    h = md5()
    h.update(text.encode("utf-8"))
    return h.hexdigest()

def compute_file_hash(path: Path) -> str:
    if not path.exists():
        return ""
    h = md5()
    with path.open("rb") as f:
        while chunk := f.read(8192):
            h.update(chunk)
    return h.hexdigest()
#-----------------------Create superuser And group_damin--------------
async def ensure_group_admin(
    session: AsyncSession,
    GroupModel: Type,
    group_name: str = "group_admin"
) -> Any:
    """تأكد من وجود مجموعة المديرين، وإن لم توجد، قم بإنشائها"""
    result = await session.execute(
        select(GroupModel)
        .where(GroupModel.name == group_name)
        .options(selectinload(GroupModel.resources))  # تحميل العلاقة
    )
    group = result.scalars().first()
    if not group:
        group = GroupModel(name=group_name, description="Default admin group")
        session.add(group)
        await session.commit()
        await session.refresh(group)
        # بعد الإنشاء تأكد من تحميل العلاقة
        await session.refresh(group, attribute_names=["resources"])
    return group


async def ensure_superuser(
    session: AsyncSession,
    UserModel: Type,
    group_admin: Any,
    email: str = "admin@example.com",
    password: str = "supersecretpassword"
) -> Any:
    """إنشاء حساب superuser إذا لم يكن موجودًا"""
    result = await session.execute(select(UserModel).where(UserModel.email == email))
    user = result.scalars().first()
    if not user:
        user = UserModel(
            full_name="Super User",
            email=email,
            password=pwd_context.hash(password),
            is_superuser=True,
            is_active=True,
        )
        user.groups.append(group_admin)
        session.add(user)
        await session.commit()
        await session.refresh(user)
    return user

# -------------------- Async Session Check --------------------
def _is_valid_async_session(obj: Any) -> bool:
    return bool(
        obj
        and hasattr(obj, "execute") and callable(getattr(obj, "execute"))
        and hasattr(obj, "commit") and callable(getattr(obj, "commit"))
        and hasattr(obj, "rollback") and callable(getattr(obj, "rollback"))
    )

# -------------------- Rate Limiting Token Bucket --------------------
class TokenBucket:
    def __init__(self, rate: float = 1.0, capacity: int = 5):
        self.rate = rate
        self.capacity = capacity
        self._tokens = capacity
        self._last = safe_now()
        self._lock = asyncio.Lock()

    async def consume(self, tokens: int = 1) -> bool:
        async with self._lock:
            now = safe_now()
            elapsed = now - self._last
            self._last = now
            self._tokens = min(self.capacity, self._tokens + elapsed * self.rate)
            if self._tokens >= tokens:
                self._tokens -= tokens
                return True
            return False

# -------------------- File Lock Manager --------------------
class FileLockManager:
    def __init__(self):
        self._locks: Dict[str, asyncio.Lock] = {}
        self._global = asyncio.Lock()

    async def acquire(self, path: Path) -> asyncio.Lock:
        key = str(path.resolve())
        async with self._global:
            lock = self._locks.get(key)
            if not lock:
                lock = asyncio.Lock()
                self._locks[key] = lock
            await lock.acquire()
            return lock

    async def release(self, path: Path):
        key = str(path.resolve())
        async with self._global:
            lock = self._locks.get(key)
            if lock and lock.locked():
                lock.release()

# -------------------- DTOs --------------------
@dataclass
class ResourceDTO:
    name: str
    path: str = ""
    types: str = ""
    resource_order: int = 0
    is_active: bool = True
    is_public: bool = False
    group_names: Set[str] = field(default_factory=set)
    parent_uuid: Optional[str] = None
    component_uuids: List[str] = field(default_factory=list)
    page_name: Optional[str] = None
    uuid: str = field(default_factory=lambda: str(uuid.uuid4()))

    @classmethod
    def from_dict(cls, entry: Dict[str, Any]) -> Optional["ResourceDTO"]:
        try:
            name = Sanitizer.sanitize(entry.get("name"))
            if not name:
                return None
            path = Sanitizer.sanitize(entry.get("path", ""))
            types_val = entry.get("types")
            if isinstance(types_val, list):
                types_val = ", ".join(map(str, types_val))
            else:
                types_val = Sanitizer.sanitize(types_val or "")
            groups_raw = entry.get("groups", []) or []
            groups = set(Sanitizer.sanitize(g) for g in groups_raw if g)
            component_uuids = entry.get("components", []) or []
            uuid_val = entry.get("uuid") or str(uuid.uuid4())
            parent_uuid = entry.get("parent_uuid") or entry.get("parent")
            return cls(
                name=name,
                path=path,
                types=types_val,
                is_active=bool(entry.get("is_active", True)),
                is_public=bool(entry.get("is_public", False)),
                resource_order=int(entry.get("resource_order") or 0),
                group_names=groups,
                component_uuids=component_uuids,
                parent_uuid=parent_uuid,
                page_name=entry.get("page"),
                uuid=uuid_val,
            )
        except Exception:
            return None

def flatten_resources(resources: List[ResourceDTO]) -> Dict[str, ResourceDTO]:
    out: Dict[str, ResourceDTO] = {r.uuid: r for r in resources}
    return out

# -------------------- Resource Cache --------------------
class ResourceCache:
    def __init__(self):
        self.lock = asyncio.Lock()
        self.uuid_to_id: Dict[str, int] = {}
        self.name_to_uuid: Dict[str, str] = {}
        self.group_name_to_id: Dict[str, int] = {}
        self._loaded = False

    async def prefill(self, session: AsyncSession):
        async with self.lock:
            if self._loaded:
                return
            res_q = await session.execute(select(Resource.id, Resource.uuid, Resource.name))
            for rid, ruuid, rname in res_q.all():
                ruuid_s = str(ruuid)
                self.uuid_to_id[ruuid_s] = rid
                self.name_to_uuid[Sanitizer.sanitize(rname or "")] = ruuid_s
            grp_q = await session.execute(select(Group.id, Group.name))
            for gid, gname in grp_q.all():
                self.group_name_to_id[gname] = gid
            self._loaded = True

    async def refresh_resources(self, session: AsyncSession):
        async with self.lock:
            self.uuid_to_id.clear()
            self.name_to_uuid.clear()
            res_q = await session.execute(select(Resource.id, Resource.uuid, Resource.name))
            for rid, ruuid, rname in res_q.all():
                ruuid_s = str(ruuid)
                self.uuid_to_id[ruuid_s] = rid
                self.name_to_uuid[Sanitizer.sanitize(rname or "")] = ruuid_s

    async def get_resource_id(self, uuid_or_name: str) -> Optional[int]:
        async with self.lock:
            if uuid_or_name in self.uuid_to_id:
                return self.uuid_to_id[uuid_or_name]
            nuuid = self.name_to_uuid.get(uuid_or_name)
            if nuuid:
                return self.uuid_to_id.get(nuuid)
            return None

    async def update_resource(self, uuid_val: str, db_id: int, name: Optional[str] = None):
        async with self.lock:
            self.uuid_to_id[uuid_val] = db_id
            if name:
                self.name_to_uuid[Sanitizer.sanitize(name)] = uuid_val

    async def update_group(self, name: str, db_id: int):
        async with self.lock:
            self.group_name_to_id[Sanitizer.sanitize(name)] = db_id

# -------------------- Bulk Upserter --------------------
class BulkUpserter:
    def __init__(self, session: AsyncSession, cache: ResourceCache, chunk_size: int = CHUNK_SIZE, max_ops_per_sec: int = MAX_OPS_PER_INTERVAL):
        self.session = session
        self.cache = cache
        self.chunk_size = chunk_size
        self.max_ops = max_ops_per_sec
        self.op_count = 0
        self.last_reset = safe_now()

    async def _maybe_rate_sleep(self):
        now = safe_now()
        if now - self.last_reset >= 1.0:
            self.op_count = 0
            self.last_reset = now
        if self.op_count >= self.max_ops:
            await asyncio.sleep(RATE_LIMIT_INTERVAL)
            self.op_count = 0
            self.last_reset = safe_now()
        self.op_count += 1

    async def upsert_resources(self, resources: List[Dict[str, Any]]):
        if not resources:
            return
        table = Resource.__table__
        for i in range(0, len(resources), self.chunk_size):
            chunk = resources[i:i + self.chunk_size]
            stmt = (
                pg_insert(table)
                .values(chunk)
                .on_conflict_do_update(
                    index_elements=["uuid"],
                    set_={
                        "name": pg_insert(table).excluded.name,
                        "path": pg_insert(table).excluded.path,
                        "types": pg_insert(table).excluded.types,
                        "is_public": pg_insert(table).excluded.is_public,
                        "resource_order": pg_insert(table).excluded.resource_order,
                    },
                )
            )
            await self.session.execute(stmt)
            await self.session.commit()
            metrics["resources_upserted"] += len(chunk)
            await self._maybe_rate_sleep()

    async def upsert_groups(self, groups: List[Dict[str, Any]]):
        if not groups:
            return
        table = Group.__table__
        for i in range(0, len(groups), self.chunk_size):
            chunk = groups[i:i + self.chunk_size]
            stmt = (
                pg_insert(table)
                .values(chunk)
                .on_conflict_do_update(index_elements=["name"], set_={"description": pg_insert(table).excluded.description})
            )
            await self.session.execute(stmt)
            await self.session.commit()
            metrics["groups_upserted"] += len(chunk)
            await self._maybe_rate_sleep()

    async def sync_group_resource_links(self, desired: Set[Tuple[int, int]]):
        sel = await self.session.execute(select(group_resource.c.group_id, group_resource.c.resource_id))
        current = set(sel.all())
        to_remove = current - desired
        to_add = desired - current

        for gid, rid in to_remove:
            await self.session.execute(group_resource.delete().where(and_(group_resource.c.group_id == gid,
                                                                         group_resource.c.resource_id == rid)))
            metrics["group_resource_links_removed"] += 1
        await self.session.commit()

        add_rows = [{"group_id": gid, "resource_id": rid} for gid, rid in to_add]
        for i in range(0, len(add_rows), self.chunk_size):
            await self.session.execute(pg_insert(group_resource).values(add_rows[i:i + self.chunk_size]).on_conflict_do_nothing())
            await self.session.commit()
            metrics["group_resource_links_added"] += len(add_rows[i:i + self.chunk_size])
            await self._maybe_rate_sleep()

    async def sync_resource_page_rel(self, desired: Set[Tuple[int, int]]):
        sel = await self.session.execute(select(resource_page_rel.c.parent_id, resource_page_rel.c.component_id))
        current = set(sel.all())
        to_remove = current - desired
        to_add = desired - current

        for p, c in to_remove:
            await self.session.execute(resource_page_rel.delete().where(and_(resource_page_rel.c.parent_id == p,
                                                                            resource_page_rel.c.component_id == c)))
            metrics["resource_page_links_removed"] += 1
        await self.session.commit()

        add_rows = [{"parent_id": p, "component_id": c} for p, c in to_add]
        for i in range(0, len(add_rows), self.chunk_size):
            await self.session.execute(pg_insert(resource_page_rel).values(add_rows[i:i + self.chunk_size]).on_conflict_do_nothing())
            await self.session.commit()
            metrics["resource_page_links_added"] += len(add_rows[i:i + self.chunk_size])
            await self._maybe_rate_sleep()

# -------------------- Main Service --------------------
class ResourceSyncService:
    def __init__(self, session_factory: Callable[[], AsyncSession]):
        self.session_factory = session_factory
        self.cache = ResourceCache()
        self.token_bucket = TokenBucket(rate=MAX_OPS_PER_INTERVAL, capacity=max(5, MAX_OPS_PER_INTERVAL * 2))
        self.file_locks = FileLockManager()

    async def dump_db_snapshot_streaming(
            self,
            session: AsyncSession,
            snapshot_path: Path,
            allowed_resource_names: Optional[Set[str]] = None,
            avoid_rewrite_hash: Optional[str] = None
    ):
        snapshot_path.parent.mkdir(parents=True, exist_ok=True)

        # جلب الموارد
        res_q = await session.execute(
            select(Resource.id, Resource.uuid, Resource.name)
        )
        rows = res_q.all()

        # بناء قاموس id -> uuid فقط للموارد المسموح بها
        id_to_uuid: Dict[int, str] = {}
        for rid, ruuid, name in rows:
            if allowed_resource_names is None or name in allowed_resource_names:
                id_to_uuid[rid] = str(ruuid)

        # جلب المجموعات
        gid_to_name: Dict[int, str] = {}
        selg = await session.execute(select(Group.id, Group.name))
        for gid, gname in selg.all():
            gid_to_name[gid] = gname

        # جلب روابط الموارد لكل مجموعة
        group_resource_q = await session.execute(select(group_resource.c.group_id, group_resource.c.resource_id))
        gid_to_resources: Dict[int, List[str]] = {gid: [] for gid in gid_to_name.keys()}
        for gid, rid in group_resource_q.all():
            if rid in id_to_uuid:
                gid_to_resources[gid].append(id_to_uuid[rid])

        # إنشاء JSON مبسط
        groups_out = []
        for gid, gname in gid_to_name.items():
            groups_out.append({
                "name": gname,
                "resource_uuids": gid_to_resources.get(gid, [])
            })

        # حفظ الملف
        tmp = snapshot_path.with_suffix(snapshot_path.suffix + ".tmp")
        with tmp.open("w", encoding="utf-8") as f:
            f.write(json.dumps({"groups": groups_out}, ensure_ascii=False, indent=2))

        # حساب hash للتحقق من التغيير
        new_hash = compute_file_hash(tmp)
        if avoid_rewrite_hash and avoid_rewrite_hash == new_hash:
            tmp.unlink(missing_ok=True)
            return new_hash

        tmp.replace(snapshot_path)
        return new_hash

    async def sync_file(self, file_path: Path):
        try:
            size = file_path.stat().st_size
        except FileNotFoundError:
            return
        if size > MAX_FILE_SIZE_MB * 1024 * 1024:
            metrics["files_rejected_size"] += 1
            return
        allowed = await self.token_bucket.consume(1)
        if not allowed:
            metrics["files_rate_limited"] += 1
            return
        lock = await self.file_locks.acquire(file_path)
        try:
            raw = file_path.read_text(encoding="utf-8")
            if Sanitizer.looks_suspicious_file(raw):
                metrics["files_rejected_suspicious"] += 1
                return
            try:
                data = json.loads(raw)
            except Exception:
                metrics["files_rejected_invalid_json"] += 1
                return

            resources_list = data.get("resources", [])
            groups_list = data.get("groups", [])
            dtos = [ResourceDTO.from_dict(r) for r in resources_list]
            dtos = [d for d in dtos if d]
            all_dtos = flatten_resources(dtos)
            incoming_uuids = set(all_dtos.keys())

            async_cm = self.session_factory()
            async with async_cm as session:
                await self.cache.prefill(session)
                upserter = BulkUpserter(session, self.cache)

                resource_rows = [{"uuid": dto.uuid, "name": dto.name, "path": dto.path, "types": dto.types,
                                  "is_public": dto.is_public, "resource_order": dto.resource_order} for dto in all_dtos.values()]
                if resource_rows:
                    await upserter.upsert_resources(resource_rows)

                await self.cache.refresh_resources(session)

                for dto in all_dtos.values():
                    rid = await self.cache.get_resource_id(dto.uuid)
                    pid = await self.cache.get_resource_id(dto.parent_uuid) if dto.parent_uuid else None
                    if rid is not None:
                        await session.execute(Resource.__table__.update().where(Resource.id == rid).values(parent_id=pid))
                await session.commit()

                existing_uuids = set(self.cache.uuid_to_id.keys())
                uuids_to_delete = existing_uuids - incoming_uuids
                if uuids_to_delete:
                    ids_to_delete = [self.cache.uuid_to_id[u] for u in uuids_to_delete if u in self.cache.uuid_to_id]
                    if ids_to_delete:
                        await session.execute(group_resource.delete().where(group_resource.c.resource_id.in_(ids_to_delete)))
                        await session.execute(resource_page_rel.delete().where(
                            (resource_page_rel.c.parent_id.in_(ids_to_delete)) |
                            (resource_page_rel.c.component_id.in_(ids_to_delete))
                        ))
                        await session.execute(Resource.__table__.delete().where(Resource.id.in_(ids_to_delete)))
                        await session.commit()
                        metrics["resources_deleted"] += len(ids_to_delete)
                        await self.cache.refresh_resources(session)

                group_rows = [{"name": Sanitizer.sanitize(g.get("name")), "description": Sanitizer.sanitize(g.get("description", ""))} for g in groups_list if g.get("name")]
                if group_rows:
                    await upserter.upsert_groups(group_rows)
                sel = await session.execute(select(Group.id, Group.name))
                for gid, gname in sel.all():
                    await self.cache.update_group(gname, gid)

                desired_links: Set[Tuple[int, int]] = set()
                for dto in all_dtos.values():
                    rid = await self.cache.get_resource_id(dto.uuid)
                    if rid:
                        for gname in dto.group_names:
                            gid = self.cache.group_name_to_id.get(gname)
                            if gid:
                                desired_links.add((gid, rid))
                await upserter.sync_group_resource_links(desired_links)

                desired_page_links: Set[Tuple[int, int]] = set()
                for dto in all_dtos.values():
                    parent_id = await self.cache.get_resource_id(dto.uuid)
                    for comp_uuid in dto.component_uuids:
                        child_id = await self.cache.get_resource_id(comp_uuid)
                        if parent_id and child_id:
                            desired_page_links.add((parent_id, child_id))
                await upserter.sync_resource_page_rel(desired_page_links)

                snapshot_path = file_path.parent / DB_SNAPSHOT_FILENAME
                prev_hash = compute_file_hash(snapshot_path) if snapshot_path.exists() else None
                new_hash = await self.dump_db_snapshot_streaming(session, snapshot_path, avoid_rewrite_hash=prev_hash)
                if new_hash:
                    metrics["snapshot_hash"] = new_hash

        finally:
            await self.file_locks.release(file_path)

# -------------------- Watcher --------------------
class ResourceSyncWatcher:
    def __init__(self, session_factory: Callable[[], AsyncSession], data_dir: Path):
        self.session_factory = session_factory
        self.data_dir = data_dir
        self.service = ResourceSyncService(session_factory)

    async def watch_loop(self):
        await logger_manager._log('Info',"Start Watch")
        async for changes in awatch(self.data_dir):
            for change_type, file_path in changes:
                file_path = Path(file_path)
                if file_path.name == DB_SNAPSHOT_FILENAME or file_path.suffix.lower() != ".json":
                    continue
                asyncio.create_task(self.service.sync_file(file_path))

    async def start(self):
        await self.watch_loop()

# -------------------- CLI / Entrypoint --------------------
async def main_loop(session_factory: Callable[[], AsyncSession], data_dir: Path = DATA_DIR):
    watcher = ResourceSyncWatcher(session_factory, data_dir)
    await watcher.start()

if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser(description="Resource Sync Service (async, DTO-driven)")
    parser.add_argument("--data-dir", default=str(DATA_DIR), help="Directory to watch for resource JSON files")
    args = parser.parse_args()

    async def dummy():
        pylogger.error("session_factory not provided. Integrate this module into your app and pass a real session_factory.")
    asyncio.run(dummy())
