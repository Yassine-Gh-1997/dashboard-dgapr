import pytest
from passlib.context import CryptContext
from app.models import User, LanguageEnum

# ---------------- Password Tests ----------------
def test_password_strength():
    assert User.is_strong_password("StrongPass1!") is True
    assert User.is_strong_password("weak") is False
    assert User.is_strong_password("NoSpecial123") is False
    assert User.is_strong_password("nocapital1!") is False
    assert User.is_strong_password("NOLOWER1!") is False

def test_set_and_verify_password():
    user = User(full_name="Test User", email="user@example.com")
    user.set_password("StrongPass1!")
    assert user.verify_password("StrongPass1!") is True
    assert user.verify_password("WrongPass!") is False

def test_common_password_rejected():
    user = User(full_name="Test User", email="user@example.com")
    with pytest.raises(ValueError, match="Password too common"):
        user.set_password("password")

# ---------------- Email Tests ----------------
def test_valid_email():
    assert User.is_valid_email("valid@example.com") is True
    assert User.is_valid_email("invalid-email") is False

def test_sanitize_email():
    email = User.sanitize_email("  USER@Example.COM  ")
    assert email == "user@example.com"

# ---------------- Name Sanitization Tests ----------------
def test_sanitize_name_removes_html():
    cleaned = User.sanitize_name("<b>John Doe</b>")
    assert cleaned == "John Doe"

def test_sanitize_name_removes_special_chars():
    cleaned = User.sanitize_name("Test@User$%^&")
    assert cleaned == "TestUser"

# ---------------- Field Validation Tests ----------------
def test_validate_fields_ok():
    user = User(full_name="Ali Ahmed", email="ali@example.com", language=LanguageEnum.ar)
    user.validate_fields()
    assert user.full_name == "Ali Ahmed"
    assert user.email == "ali@example.com"
    assert user.language == LanguageEnum.ar

def test_validate_fields_short_name():
    user = User(full_name="Al", email="ali@example.com")
    with pytest.raises(ValueError, match="Full name too short"):
        user.validate_fields()

def test_validate_fields_invalid_email():
    user = User(full_name="Ali Ahmed", email="invalid-email")
    with pytest.raises(ValueError, match="Invalid email format"):
        user.validate_fields()

def test_validate_fields_invalid_language():
    user = User(full_name="Ali Ahmed", email="ali@example.com", language="xx")
    with pytest.raises(ValueError, match="Invalid language code"):
        user.validate_fields()
