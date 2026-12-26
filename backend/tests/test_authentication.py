
import pytest
from unittest.mock import MagicMock
from fastapi import HTTPException

from main import authenticate, assign_role
from schemas import AuthenticationRequest, UserRoleCreate


def fake_db(*responses):
    db = MagicMock()
    db.query.return_value.filter.return_value.first.side_effect = responses
    return db


# UT-16: Successful fingerprint authentication
def test_valid_fingerprint():
    fingerprint = MagicMock(user_id=1)
    user = MagicMock(user_id=1, name="Test Student")
    db = fake_db(fingerprint, user)

    result = authenticate(
        AuthenticationRequest(fingerprint_template="VALID_FP"),
        db=db
    )

    assert result["authenticated"] is True
    assert result["method"] == "Fingerprint"
    assert result["fallback_used"] is False
    assert result["user_id"] == 1
    db.commit.assert_called_once()


# UT-17: Invalid fingerprint rejected
def test_invalid_fingerprint():
    db = fake_db(None)

    result = authenticate(
        AuthenticationRequest(fingerprint_template="INVALID_FP"),
        db=db
    )

    assert result["authenticated"] is False
    assert result["method"] is None
    db.commit.assert_called_once()


# UT-18: Successful RFID fallback
def test_rfid_fallback():
    tag = MagicMock(user_id=1)
    user = MagicMock(user_id=1, name="Test Student")
    db = fake_db(None, tag, user)

    result = authenticate(
        AuthenticationRequest(
            fingerprint_template="INVALID_FP",
            rfid_uid="VALID_RFID"
        ),
        db=db
    )

    assert result["authenticated"] is True
    assert result["method"] == "RFID"
    assert result["fallback_used"] is True
    assert db.commit.call_count == 2


# UT-19: Both authentication methods fail
def test_invalid_fingerprint_and_rfid():
    db = fake_db(None, None)

    result = authenticate(
        AuthenticationRequest(
            fingerprint_template="INVALID_FP",
            rfid_uid="INVALID_RFID"
        ),
        db=db
    )

    assert result["authenticated"] is False
    assert result["user_id"] is None
    assert result["fallback_used"] is True
    assert db.commit.call_count == 2


# UT-20: Reject authentication without credentials
def test_missing_authentication_credentials():
    db = fake_db()

    with pytest.raises(HTTPException) as error:
        authenticate(AuthenticationRequest(), db=db)

    assert error.value.status_code == 400
    db.commit.assert_not_called()


# UT-21: Reject unknown service
def test_unknown_service():
    db = fake_db(None)

    with pytest.raises(HTTPException) as error:
        authenticate(
            AuthenticationRequest(
                fingerprint_template="TEST_FP",
                service_id=999
            ),
            db=db
        )

    assert error.value.status_code == 404
    db.commit.assert_not_called()


# UT-22: Assign a valid role
def test_assign_valid_role():
    user = MagicMock(user_id=1)
    role = MagicMock(role_id=2)
    db = fake_db(user, role, None)

    result = assign_role(
        UserRoleCreate(user_id=1, role_id=2),
        db=db
    )

    assert result["message"] == "Role assigned successfully"
    assert result["user_id"] == 1
    assert result["role_id"] == 2
    db.add.assert_called_once()
    db.commit.assert_called_once()


# UT-23: Reject role assignment to unknown user
def test_role_assignment_unknown_user():
    db = fake_db(None)

    with pytest.raises(HTTPException) as error:
        assign_role(
            UserRoleCreate(user_id=999, role_id=2),
            db=db
        )

    assert error.value.status_code == 404
    db.commit.assert_not_called()


# UT-24: Reject role assignment with unknown role
def test_role_assignment_unknown_role():
    db = fake_db(MagicMock(user_id=1), None)

    with pytest.raises(HTTPException) as error:
        assign_role(
            UserRoleCreate(user_id=1, role_id=999),
            db=db
        )

    assert error.value.status_code == 404
    db.commit.assert_not_called()


# UT-25: Prevent duplicate role assignment
def test_duplicate_role_assignment():
    db = fake_db(
        MagicMock(user_id=1),
        MagicMock(role_id=2),
        MagicMock()
    )

    with pytest.raises(HTTPException) as error:
        assign_role(
            UserRoleCreate(user_id=1, role_id=2),
            db=db
        )

    assert error.value.status_code == 400
    db.commit.assert_not_called()
