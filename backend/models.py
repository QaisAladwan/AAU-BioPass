from sqlalchemy import Column, Integer, String, ForeignKey, DateTime
from datetime import datetime
from database import Base


class User(Base):
    __tablename__ = "users"

    user_id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(150), unique=True, nullable=False)
    phone = Column(String(20))
    status = Column(String(30))


class Role(Base):
    __tablename__ = "roles"

    role_id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    description = Column(String(255))


class UserRole(Base):
    __tablename__ = "user_roles"

    user_id = Column(
        Integer,
        ForeignKey("users.user_id"),
        primary_key=True
    )

    role_id = Column(
        Integer,
        ForeignKey("roles.role_id"),
        primary_key=True
    )


class Service(Base):
    __tablename__ = "services"

    service_id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    type = Column(String(50))


class FingerprintTemplate(Base):
    __tablename__ = "fingerprint_templates"

    template_id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.user_id")
    )

    template_hash = Column(String(255))

    registered_at = Column(
        DateTime,
        default=datetime.now
    )


class RFIDTag(Base):
    __tablename__ = "rfid_tags"

    tag_id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.user_id")
    )

    uid = Column(String(100))

    registered_at = Column(
        DateTime,
        default=datetime.now
    )


class AuthenticationAttempt(Base):
    __tablename__ = "authentication_attempts"

    attempt_id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.user_id")
    )

    service_id = Column(
        Integer,
        ForeignKey("services.service_id")
    )

    method = Column(String(50))
    result = Column(String(50))

    timestamp = Column(
        DateTime,
        default=datetime.now
    )
class Course(Base):
    __tablename__ = "courses"

    course_id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)

    instructor_id = Column(
        Integer,
        ForeignKey("users.user_id")
    )

    schedule = Column(String(100))


class AttendanceRecord(Base):
    __tablename__ = "attendance_records"

    attendance_id = Column(Integer, primary_key=True, index=True)

    course_id = Column(
        Integer,
        ForeignKey("courses.course_id")
    )

    user_id = Column(
        Integer,
        ForeignKey("users.user_id")
    )

    status = Column(String(50))

    timestamp = Column(
        DateTime,
        default=datetime.now
    )
class QueueTicket(Base):
    __tablename__ = "queue_tickets"

    ticket_id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.user_id")
    )

    office = Column(String(100))
    status = Column(String(50))

    created_at = Column(
        DateTime,
        default=datetime.now
    )


class Book(Base):
    __tablename__ = "books"

    book_id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    author = Column(String(150))
    status = Column(String(50))


class BorrowTransaction(Base):
    __tablename__ = "borrow_transactions"

    trans_id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.user_id")
    )

    book_id = Column(
        Integer,
        ForeignKey("books.book_id")
    )

    borrow_at = Column(
        DateTime,
        default=datetime.now
    )

    return_at = Column(DateTime)

    fine = Column(String(50))
    status = Column(String(50))
class FacilityAccess(Base):
    __tablename__ = "facility_access"

    access_id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.user_id")
    )

    facility = Column(String(100))
    status = Column(String(50))

    timestamp = Column(
        DateTime,
        default=datetime.now
    )


class MedicalRecord(Base):
    __tablename__ = "medical_records"

    medical_record_id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.user_id")
    )

    visit_date = Column(DateTime)
    diagnosis = Column(String(255))
    notes = Column(String(500))


class EPrescription(Base):
    __tablename__ = "e_prescriptions"

    prescription_id = Column(Integer, primary_key=True, index=True)

    medical_record_id = Column(
        Integer,
        ForeignKey("medical_records.medical_record_id")
    )

    physician_id = Column(
        Integer,
        ForeignKey("users.user_id")
    )

    pharmacist_id = Column(
        Integer,
        ForeignKey("users.user_id")
    )

    medication = Column(String(255))
    instructions = Column(String(500))
    status = Column(String(50))

    issued_at = Column(
        DateTime,
        default=datetime.now
    )

    dispensed_at = Column(DateTime)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    log_id = Column(Integer, primary_key=True, index=True)

    actor_id = Column(
        Integer,
        ForeignKey("users.user_id")
    )

    action = Column(String(255))
    entity = Column(String(100))

    timestamp = Column(
        DateTime,
        default=datetime.now
    )