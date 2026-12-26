
import pytest
from pydantic import ValidationError

from schemas import (
    UserCreate,
    FingerprintCreate,
    RFIDCreate,
    AuthenticationRequest,
    AttendanceCheckIn,
    QueueTicketCreate,
    QueueStatusUpdate,
    BookCreate,
    BorrowRequest,
    FacilityAccessRequest,
    HealthCheckInRequest,
    PhysicianConsultationRequest,
    EPrescriptionCreate,
    DispensePrescriptionRequest,
)


# UT-01: Valid user data
def test_valid_user():
    user = UserCreate(
        name="Test Student",
        email="student@example.com"
    )
    assert user.name == "Test Student"
    assert user.status == "active"


# UT-02: Missing required user field
def test_missing_user_name():
    with pytest.raises(ValidationError):
        UserCreate(email="student@example.com")


# UT-03: Valid fingerprint registration data
def test_fingerprint_schema():
    fingerprint = FingerprintCreate(
        user_id=1,
        template_hash="TEST_FP_HASH"
    )
    assert fingerprint.user_id == 1
    assert fingerprint.template_hash == "TEST_FP_HASH"


# UT-04: Invalid RFID user ID type
def test_invalid_rfid_user_id():
    with pytest.raises(ValidationError):
        RFIDCreate(user_id="invalid_id", uid="TEST_RFID")


# UT-05: Authentication using simulated fingerprint
def test_authentication_schema():
    auth = AuthenticationRequest(
        fingerprint_template="TEST_FP",
        rfid_uid=None
    )
    assert auth.fingerprint_template == "TEST_FP"
    assert auth.rfid_uid is None


# UT-06: Missing course ID
def test_attendance_missing_course():
    with pytest.raises(ValidationError):
        AttendanceCheckIn(
            fingerprint_template="TEST_FP"
        )


# UT-07: Valid queue request
def test_queue_ticket_schema():
    ticket = QueueTicketCreate(
        office="Registrar",
        fingerprint_template="TEST_FP"
    )
    assert ticket.office == "Registrar"


# UT-08: Queue status update
def test_queue_status_schema():
    update = QueueStatusUpdate(status="Completed")
    assert update.status == "Completed"


# UT-09: Default book availability
def test_book_default_status():
    book = BookCreate(
        title="Software Engineering",
        author="Ian Sommerville"
    )
    assert book.status == "Available"


# UT-10: Valid borrowing request
def test_borrow_request_schema():
    request = BorrowRequest(
        book_id=1,
        fingerprint_template="TEST_FP"
    )
    assert request.book_id == 1


# UT-11: Valid facility access request
def test_facility_access_schema():
    request = FacilityAccessRequest(
        facility="Computer Lab",
        fingerprint_template="TEST_FP"
    )
    assert request.facility == "Computer Lab"


# UT-12: Health check-in schema
def test_health_checkin_schema():
    request = HealthCheckInRequest(
        fingerprint_template="TEST_FP"
    )
    assert request.fingerprint_template == "TEST_FP"


# UT-13: Physician consultation
def test_physician_consultation():
    consultation = PhysicianConsultationRequest(
        physician_id=3,
        diagnosis="TEST_DIAGNOSIS"
    )
    assert consultation.physician_id == 3


# UT-14: Missing prescription medication
def test_prescription_missing_medication():
    with pytest.raises(ValidationError):
        EPrescriptionCreate(
            medical_record_id=3,
            physician_id=3
        )


# UT-15: Valid dispensing request
def test_dispense_prescription_schema():
    request = DispensePrescriptionRequest(
        pharmacist_id=4,
        fingerprint_template="TEST_FP"
    )
    assert request.pharmacist_id == 4
