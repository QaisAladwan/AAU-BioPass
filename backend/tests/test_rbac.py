
import pytest
from unittest.mock import MagicMock
from fastapi import HTTPException

from main import create_e_prescription, dispense_prescription
from schemas import EPrescriptionCreate, DispensePrescriptionRequest


def fake_db(*responses):
    db = MagicMock()

    results = iter(responses)

    def get_result():
        return next(results)

    db.query.return_value.filter.return_value.first.side_effect = get_result

    db.query.return_value.join.return_value.filter.return_value.first.side_effect = get_result

    return db


# ST-16: Reject user without Physician role
def test_non_physician_cannot_create_prescription():
    medical_record = MagicMock(medical_record_id=3)
    db = fake_db(medical_record, None)

    request = EPrescriptionCreate(
        medical_record_id=3,
        physician_id=1,
        medication="TEST_MEDICATION",
        instructions="TEST ONLY"
    )

    with pytest.raises(HTTPException) as error:
        create_e_prescription(
            request,
            db=db,
            current_user=MagicMock(user_id=1)
        )

    assert error.value.status_code == 403
    assert error.value.detail == "User is not authorized as a physician"
    db.commit.assert_not_called()

# ST-17: Reject user without Pharmacist role
def test_non_pharmacist_cannot_dispense():
    prescription = MagicMock()
    prescription.status = "Pending"

    db = fake_db(prescription, None)

    request = DispensePrescriptionRequest(
        pharmacist_id=1,
        fingerprint_template="TEST_FP"
    )

    with pytest.raises(HTTPException) as error:
        dispense_prescription(
            prescription_id=3,
            request=request,
            db=db,
            current_user=MagicMock(user_id=1)
        )

    assert error.value.status_code == 403
    assert error.value.detail == "User is not authorized as a pharmacist"
    db.commit.assert_not_called()


# ST-18: Reject patient identity mismatch
def test_patient_identity_mismatch():
    prescription = MagicMock()
    prescription.status = "Pending"
    prescription.medical_record_id = 3

    pharmacist_role = MagicMock()
    medical_record = MagicMock(user_id=1)
    fingerprint = MagicMock(user_id=6)

    db = fake_db(
        prescription,
        pharmacist_role,
        medical_record,
        fingerprint
    )

    request = DispensePrescriptionRequest(
        pharmacist_id=4,
        fingerprint_template="OTHER_PATIENT_FP"
    )

    with pytest.raises(HTTPException) as error:
        dispense_prescription(
            prescription_id=3,
            request=request,
            db=db,
            current_user=MagicMock(user_id=4)
        )

    assert error.value.status_code == 403
    assert "does not match" in error.value.detail
    db.commit.assert_not_called()


# ST-19: Reject already dispensed prescription
def test_duplicate_dispensing():
    prescription = MagicMock()
    prescription.status = "Dispensed"

    db = fake_db(prescription)

    request = DispensePrescriptionRequest(
        pharmacist_id=4,
        fingerprint_template="TEST_FP"
    )

    with pytest.raises(HTTPException) as error:
        dispense_prescription(
            prescription_id=3,
            request=request,
            db=db,
            current_user=MagicMock(user_id=4)
        )

    assert error.value.status_code == 400
    assert error.value.detail == "Prescription already dispensed"
    db.commit.assert_not_called()
