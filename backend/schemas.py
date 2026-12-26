from pydantic import BaseModel
from typing import Optional
from datetime import datetime


# -------------------------
# USER
# -------------------------

class UserCreate(BaseModel):
    name: str
    email: str
    phone: Optional[str] = None
    status: Optional[str] = "active"


class UserResponse(BaseModel):
    user_id: int
    name: str
    email: str
    phone: Optional[str] = None
    status: Optional[str] = None

    model_config = {
        "from_attributes": True
    }


# -------------------------
# ROLE
# -------------------------

class RoleCreate(BaseModel):
    name: str
    description: Optional[str] = None


class RoleResponse(BaseModel):
    role_id: int
    name: str
    description: Optional[str] = None

    model_config = {
        "from_attributes": True
    }


class UserRoleCreate(BaseModel):
    user_id: int
    role_id: int


# -------------------------
# FINGERPRINT
# -------------------------

class FingerprintCreate(BaseModel):
    user_id: int
    template_hash: str


class FingerprintResponse(BaseModel):
    template_id: int
    user_id: int
    template_hash: str
    registered_at: datetime

    model_config = {
        "from_attributes": True
    }


# -------------------------
# RFID
# -------------------------

class RFIDCreate(BaseModel):
    user_id: int
    uid: str


class RFIDResponse(BaseModel):
    tag_id: int
    user_id: int
    uid: str
    registered_at: datetime

    model_config = {
        "from_attributes": True
    }


# -------------------------
# AUTHENTICATION
# -------------------------

class AuthenticationRequest(BaseModel):
    fingerprint_template: Optional[str] = None
    rfid_uid: Optional[str] = None
    service_id: Optional[int] = None
class CourseCreate(BaseModel):
    name: str
    instructor_id: int
    schedule: Optional[str] = None


class CourseResponse(BaseModel):
    course_id: int
    name: str
    instructor_id: int
    schedule: Optional[str] = None

    model_config = {
        "from_attributes": True
    }


class AttendanceCheckIn(BaseModel):
    course_id: int
    fingerprint_template: Optional[str] = None
    rfid_uid: Optional[str] = None


class AttendanceResponse(BaseModel):
    attendance_id: int
    course_id: int
    user_id: int
    status: str
    timestamp: datetime

    model_config = {
        "from_attributes": True
    }
# -------------------------
# QUEUE MANAGEMENT
# -------------------------

class QueueTicketCreate(BaseModel):
    office: str
    fingerprint_template: Optional[str] = None
    rfid_uid: Optional[str] = None


class QueueTicketResponse(BaseModel):
    ticket_id: int
    user_id: int
    office: str
    status: str
    created_at: datetime

    model_config = {
        "from_attributes": True
    }


class QueueStatusUpdate(BaseModel):
    status: str
# -------------------------
# LIBRARY
# -------------------------

class BookCreate(BaseModel):
    title: str
    author: Optional[str] = None
    status: Optional[str] = "Available"


class BookResponse(BaseModel):
    book_id: int
    title: str
    author: Optional[str] = None
    status: Optional[str] = None

    model_config = {
        "from_attributes": True
    }


class BorrowRequest(BaseModel):
    book_id: int
    fingerprint_template: Optional[str] = None
    rfid_uid: Optional[str] = None


class BorrowTransactionResponse(BaseModel):
    trans_id: int
    user_id: int
    book_id: int
    borrow_at: datetime
    return_at: Optional[datetime] = None
    fine: Optional[str] = None
    status: Optional[str] = None

    model_config = {
        "from_attributes": True
    }
# -------------------------
# FACILITY ACCESS
# -------------------------

class FacilityAccessRequest(BaseModel):
    facility: str
    fingerprint_template: Optional[str] = None
    rfid_uid: Optional[str] = None


class FacilityAccessResponse(BaseModel):
    access_id: int
    user_id: int
    facility: str
    status: str
    timestamp: datetime

    model_config = {
        "from_attributes": True
    }
# -------------------------
# HEALTH CENTER
# -------------------------

class HealthCheckInRequest(BaseModel):
    fingerprint_template: Optional[str] = None
    rfid_uid: Optional[str] = None


class PhysicianConsultationRequest(BaseModel):
    physician_id: int
    diagnosis: str
    notes: Optional[str] = None


class EPrescriptionCreate(BaseModel):
    medical_record_id: int
    physician_id: int
    medication: str
    instructions: Optional[str] = None


class EPrescriptionResponse(BaseModel):
    prescription_id: int
    medical_record_id: int
    physician_id: int
    pharmacist_id: Optional[int] = None
    medication: str
    instructions: Optional[str] = None
    status: str
    issued_at: datetime
    dispensed_at: Optional[datetime] = None

    model_config = {
        "from_attributes": True
    }


class DispensePrescriptionRequest(BaseModel):
    pharmacist_id: int
    fingerprint_template: Optional[str] = None
    rfid_uid: Optional[str] = None