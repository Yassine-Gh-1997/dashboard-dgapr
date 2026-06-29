import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, clear_mappers

from app.models import Base, Resource, sync_resources


# ---------------- إعداد قاعدة بيانات مؤقتة ----------------
@pytest.fixture(scope="function")
def db_session():
    """تهيئة SQLite in-memory لكل اختبار"""
    engine = create_engine("sqlite:///:memory:", echo=False)
    TestingSessionLocal = sessionmaker(bind=engine)
    Base.metadata.create_all(bind=engine)
    session = TestingSessionLocal()
    yield session
    session.close()
    clear_mappers()
    Base.metadata.drop_all(bind=engine)


# ---------------- اختبارات sync_resources ----------------
def test_add_single_resource(db_session):
    resources = [
        {"name": "Navbar", "type": "navbar", "path": "/"}
    ]
    sync_resources(db_session, resources)

    res = db_session.query(Resource).filter_by(name="Navbar").first()
    assert res is not None
    assert res.type == "navbar"
    assert res.path == "/"


def test_add_nested_resources(db_session):
    resources = [
        {
            "name": "Navbar",
            "type": "navbar",
            "path": "/",
            "children": [
                {"name": "Home", "type": "page", "path": "/home"},
                {"name": "About", "type": "page", "path": "/about"},
            ],
        }
    ]
    sync_resources(db_session, resources)

    navbar = db_session.query(Resource).filter_by(name="Navbar").first()
    assert navbar is not None
    assert len(navbar.children) == 2
    child_names = [c.name for c in navbar.children]
    assert "Home" in child_names
    assert "About" in child_names


def test_update_existing_resource(db_session):
    # إضافة أولية
    resources = [
        {"name": "Navbar", "type": "navbar", "path": "/old"}
    ]
    sync_resources(db_session, resources)

    # تحديث نفس الـ resource
    updated = [
        {"name": "Navbar", "type": "navbar", "path": "/new"}
    ]
    sync_resources(db_session, updated)

    res = db_session.query(Resource).filter_by(name="Navbar").first()
    assert res.path == "/new"


def test_invalid_resource_missing_name(db_session):
    bad_resources = [
        {"type": "navbar", "path": "/"}
    ]
    with pytest.raises(ValueError, match="Resource must have at least 'name' and 'type'"):
        sync_resources(db_session, bad_resources)


def test_invalid_resource_missing_type(db_session):
    bad_resources = [
        {"name": "Navbar", "path": "/"}
    ]
    with pytest.raises(ValueError, match="Resource must have at least 'name' and 'type'"):
        sync_resources(db_session, bad_resources)
