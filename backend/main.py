from fastapi import FastAPI, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime
from fastapi.middleware.cors import CORSMiddleware
from database import engine, SessionLocal
from security import create_access_token, require_role

from models import (
    Base,
    User,
    Role,
    UserRole,
    FingerprintTemplate,
    RFIDTag,
    AuthenticationAttempt,
    Service,
    Course,
    AttendanceRecord,
    QueueTicket,
    Book,
    BorrowTransaction,
    FacilityAccess,
    MedicalRecord,
    EPrescription
)
from schemas import (
    UserCreate,
    UserResponse,
    RoleCreate,
    RoleResponse,
    UserRoleCreate,
    FingerprintCreate,
    FingerprintResponse,
    RFIDCreate,
    RFIDResponse,
    AuthenticationRequest,
    CourseCreate,
    CourseResponse,
    AttendanceCheckIn,
    AttendanceResponse,
    QueueTicketCreate,
    QueueTicketResponse,
    QueueStatusUpdate,
    BookCreate,
    BookResponse,
    BorrowRequest,
    BorrowTransactionResponse,
    FacilityAccessRequest,
    FacilityAccessResponse ,
    HealthCheckInRequest,
    PhysicianConsultationRequest,
    EPrescriptionCreate,
    EPrescriptionResponse,
    DispensePrescriptionRequest
)

Base.metadata.create_all(bind=engine)

app = FastAPI(title="AAU-BioPass API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# -------------------------
# DATABASE SESSION
# -------------------------

def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()


# -------------------------
# ROOT
# -------------------------

@app.get("/")
def root():
    return {
        "message": "AAU-BioPass backend is running"
    }


# -------------------------
# USERS
# -------------------------

@app.post("/users", response_model=UserResponse)
def create_user(
    user: UserCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Administrator"))
):

    existing_user = db.query(User).filter(
        User.email == user.email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="Email already registered"
        )

    new_user = User(
        name=user.name,
        email=user.email,
        phone=user.phone,
        status=user.status,
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return new_user


@app.get("/users", response_model=list[UserResponse])
def get_users(
    db: Session = Depends(get_db)
):
    return db.query(User).all()


@app.get("/users/{user_id}", response_model=UserResponse)
def get_user(
    user_id: int,
    db: Session = Depends(get_db)
):

    user = db.query(User).filter(
        User.user_id == user_id
    ).first()

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    return user


# -------------------------
# ROLES
# -------------------------

@app.post("/roles", response_model=RoleResponse)
def create_role(
    role: RoleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Administrator"))
):

    existing_role = db.query(Role).filter(
        Role.name == role.name
    ).first()

    if existing_role:
        raise HTTPException(
            status_code=400,
            detail="Role already exists"
        )

    new_role = Role(
        name=role.name,
        description=role.description
    )

    db.add(new_role)
    db.commit()
    db.refresh(new_role)

    return new_role


@app.get("/roles", response_model=list[RoleResponse])
def get_roles(
    db: Session = Depends(get_db)
):
    return db.query(Role).all()


# -------------------------
# USER ROLES
# -------------------------

@app.post("/user-roles")
def assign_role(
    user_role: UserRoleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Administrator"))
):

    user = db.query(User).filter(
        User.user_id == user_role.user_id
    ).first()

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    role = db.query(Role).filter(
        Role.role_id == user_role.role_id
    ).first()

    if not role:
        raise HTTPException(
            status_code=404,
            detail="Role not found"
        )

    existing_assignment = db.query(UserRole).filter(
        UserRole.user_id == user_role.user_id,
        UserRole.role_id == user_role.role_id
    ).first()

    if existing_assignment:
        raise HTTPException(
            status_code=400,
            detail="Role already assigned to user"
        )

    new_assignment = UserRole(
        user_id=user_role.user_id,
        role_id=user_role.role_id
    )

    db.add(new_assignment)
    db.commit()

    return {
        "message": "Role assigned successfully",
        "user_id": user_role.user_id,
        "role_id": user_role.role_id
    }


# -------------------------
# FINGERPRINT ENROLLMENT
# -------------------------

@app.post(
    "/fingerprints",
    response_model=FingerprintResponse
)
def register_fingerprint(
    fingerprint: FingerprintCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Administrator"))
):

    user = db.query(User).filter(
        User.user_id == fingerprint.user_id
    ).first()

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    new_fingerprint = FingerprintTemplate(
        user_id=fingerprint.user_id,
        template_hash=fingerprint.template_hash
    )

    db.add(new_fingerprint)
    db.commit()
    db.refresh(new_fingerprint)

    return new_fingerprint


@app.get(
    "/fingerprints/{user_id}",
    response_model=list[FingerprintResponse]
)
def get_user_fingerprints(
    user_id: int,
    db: Session = Depends(get_db)
):

    return db.query(FingerprintTemplate).filter(
        FingerprintTemplate.user_id == user_id
    ).all()


# -------------------------
# RFID ENROLLMENT
# -------------------------

@app.post(
    "/rfid",
    response_model=RFIDResponse
)
def register_rfid(
    rfid: RFIDCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Administrator"))
):

    user = db.query(User).filter(
        User.user_id == rfid.user_id
    ).first()

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    existing_tag = db.query(RFIDTag).filter(
        RFIDTag.uid == rfid.uid
    ).first()

    if existing_tag:
        raise HTTPException(
            status_code=400,
            detail="RFID tag already registered"
        )

    new_tag = RFIDTag(
        user_id=rfid.user_id,
        uid=rfid.uid
    )

    db.add(new_tag)
    db.commit()
    db.refresh(new_tag)

    return new_tag


@app.get(
    "/rfid/{user_id}",
    response_model=list[RFIDResponse]
)
def get_user_rfid(
    user_id: int,
    db: Session = Depends(get_db)
):

    return db.query(RFIDTag).filter(
        RFIDTag.user_id == user_id
    ).all()


# -------------------------
# AUTHENTICATION
# -------------------------

@app.post("/authenticate")
def authenticate(
    request: AuthenticationRequest,
    db: Session = Depends(get_db)
):

    if request.service_id is not None:

        service = db.query(Service).filter(
            Service.service_id == request.service_id
        ).first()

        if not service:
            raise HTTPException(
                status_code=404,
                detail="Service not found"
            )

    if (
        request.fingerprint_template is None
        and request.rfid_uid is None
    ):
        raise HTTPException(
            status_code=400,
            detail="Fingerprint or RFID data is required"
        )

    # Fingerprint first
    if request.fingerprint_template is not None:

        fingerprint = db.query(
            FingerprintTemplate
        ).filter(
            FingerprintTemplate.template_hash
            == request.fingerprint_template
        ).first()

        if fingerprint:

            attempt = AuthenticationAttempt(
                user_id=fingerprint.user_id,
                service_id=request.service_id,
                method="Fingerprint",
                result="Success"
            )

            db.add(attempt)
            db.commit()

            user = db.query(User).filter(
                User.user_id == fingerprint.user_id
            ).first()

            if user is None:
                raise HTTPException(
                    status_code=401,
                    detail="Authenticated user not found"
                )

            return {
                "authenticated": True,
                "method": "Fingerprint",
                "fallback_used": False,
                "user_id": user.user_id,
                "name": user.name,
                "message": "Authentication successful",
                "access_token": create_access_token(user.user_id),
                "token_type": "bearer"
            }

        failed_attempt = AuthenticationAttempt(
            user_id=None,
            service_id=request.service_id,
            method="Fingerprint",
            result="Failed"
        )

        db.add(failed_attempt)
        db.commit()

    # RFID fallback
    if request.rfid_uid is not None:

        tag = db.query(RFIDTag).filter(
            RFIDTag.uid == request.rfid_uid
        ).first()

        if tag:

            attempt = AuthenticationAttempt(
                user_id=tag.user_id,
                service_id=request.service_id,
                method="RFID",
                result="Success"
            )

            db.add(attempt)
            db.commit()

            user = db.query(User).filter(
                User.user_id == tag.user_id
            ).first()

            if user is None:
                raise HTTPException(
                    status_code=401,
                    detail="Authenticated user not found"
                )
            return {
                "authenticated": True,
                "method": "RFID",
                "fallback_used": (
                    request.fingerprint_template is not None
                ),
                "user_id": user.user_id,
                "name": user.name,
                "message": "Authentication successful using RFID",
                "access_token": create_access_token(user.user_id),
                "token_type": "bearer"
            }

        failed_attempt = AuthenticationAttempt(
            user_id=None,
            service_id=request.service_id,
            method="RFID",
            result="Failed"
        )

        db.add(failed_attempt)
        db.commit()

    return {
        "authenticated": False,
        "method": None,
        "fallback_used": (
            request.fingerprint_template is not None
            and request.rfid_uid is not None
        ),
        "user_id": None,
        "message": "Authentication failed"
    }


# -------------------------
# AUTHENTICATION LOGS
# -------------------------

@app.get("/authentication-attempts")
def get_authentication_attempts(
    db: Session = Depends(get_db)
):

    return db.query(AuthenticationAttempt).all()


# -------------------------
# COURSES
# -------------------------

@app.post("/courses", response_model=CourseResponse)
def create_course(
    course: CourseCreate,
    db: Session = Depends(get_db)
):

    instructor = db.query(User).filter(
        User.user_id == course.instructor_id
    ).first()

    if not instructor:
        raise HTTPException(
            status_code=404,
            detail="Instructor user not found"
        )

    new_course = Course(
        name=course.name,
        instructor_id=course.instructor_id,
        schedule=course.schedule
    )

    db.add(new_course)
    db.commit()
    db.refresh(new_course)

    return new_course


@app.get("/courses", response_model=list[CourseResponse])
def get_courses(
    db: Session = Depends(get_db)
):
    return db.query(Course).all()


# -------------------------
# ATTENDANCE CHECK-IN
# -------------------------

@app.post(
    "/attendance/check-in",
    response_model=AttendanceResponse
)
def attendance_check_in(
    request: AttendanceCheckIn,
    db: Session = Depends(get_db)
):

    course = db.query(Course).filter(
        Course.course_id == request.course_id
    ).first()

    if not course:
        raise HTTPException(
            status_code=404,
            detail="Course not found"
        )

    if (
        request.fingerprint_template is None
        and request.rfid_uid is None
    ):
        raise HTTPException(
            status_code=400,
            detail="Fingerprint or RFID data is required"
        )

    authenticated_user_id = None

    # Fingerprint first
    if request.fingerprint_template is not None:

        fingerprint = db.query(
            FingerprintTemplate
        ).filter(
            FingerprintTemplate.template_hash
            == request.fingerprint_template
        ).first()

        if fingerprint:

            authenticated_user_id = fingerprint.user_id

            db.add(
                AuthenticationAttempt(
                    user_id=fingerprint.user_id,
                    service_id=None,
                    method="Fingerprint",
                    result="Success"
                )
            )

        else:

            db.add(
                AuthenticationAttempt(
                    user_id=None,
                    service_id=None,
                    method="Fingerprint",
                    result="Failed"
                )
            )

    # RFID fallback
    if (
        authenticated_user_id is None
        and request.rfid_uid is not None
    ):

        tag = db.query(RFIDTag).filter(
            RFIDTag.uid == request.rfid_uid
        ).first()

        if tag:

            authenticated_user_id = tag.user_id

            db.add(
                AuthenticationAttempt(
                    user_id=tag.user_id,
                    service_id=None,
                    method="RFID",
                    result="Success"
                )
            )

        else:

            db.add(
                AuthenticationAttempt(
                    user_id=None,
                    service_id=None,
                    method="RFID",
                    result="Failed"
                )
            )

    if authenticated_user_id is None:

        db.commit()

        raise HTTPException(
            status_code=401,
            detail="Authentication failed"
        )

    attendance = AttendanceRecord(
        course_id=request.course_id,
        user_id=authenticated_user_id,
        status="Present"
    )

    db.add(attendance)
    db.commit()
    db.refresh(attendance)

    return attendance


# -------------------------
# ATTENDANCE REPORTS
# -------------------------

@app.get("/attendance")
def get_all_attendance(
    db: Session = Depends(get_db)
):
    return db.query(AttendanceRecord).all()


@app.get("/attendance/course/{course_id}")
def get_course_attendance(
    course_id: int,
    db: Session = Depends(get_db)
):

    course = db.query(Course).filter(
        Course.course_id == course_id
    ).first()

    if not course:
        raise HTTPException(
            status_code=404,
            detail="Course not found"
        )

    return db.query(AttendanceRecord).filter(
        AttendanceRecord.course_id == course_id
    ).all()


# -------------------------
# QUEUE MANAGEMENT
# -------------------------

@app.post(
    "/queue-tickets",
    response_model=QueueTicketResponse
)
def create_queue_ticket(
    request: QueueTicketCreate,
    db: Session = Depends(get_db)
):

    if (
        request.fingerprint_template is None
        and request.rfid_uid is None
    ):
        raise HTTPException(
            status_code=400,
            detail="Fingerprint or RFID data is required"
        )

    authenticated_user_id = None

    # Fingerprint first
    if request.fingerprint_template is not None:

        fingerprint = db.query(
            FingerprintTemplate
        ).filter(
            FingerprintTemplate.template_hash
            == request.fingerprint_template
        ).first()

        if fingerprint:

            authenticated_user_id = fingerprint.user_id

            db.add(
                AuthenticationAttempt(
                    user_id=fingerprint.user_id,
                    service_id=None,
                    method="Fingerprint",
                    result="Success"
                )
            )

        else:

            db.add(
                AuthenticationAttempt(
                    user_id=None,
                    service_id=None,
                    method="Fingerprint",
                    result="Failed"
                )
            )

    # RFID fallback
    if (
        authenticated_user_id is None
        and request.rfid_uid is not None
    ):

        tag = db.query(RFIDTag).filter(
            RFIDTag.uid == request.rfid_uid
        ).first()

        if tag:

            authenticated_user_id = tag.user_id

            db.add(
                AuthenticationAttempt(
                    user_id=tag.user_id,
                    service_id=None,
                    method="RFID",
                    result="Success"
                )
            )

        else:

            db.add(
                AuthenticationAttempt(
                    user_id=None,
                    service_id=None,
                    method="RFID",
                    result="Failed"
                )
            )

    if authenticated_user_id is None:

        db.commit()

        raise HTTPException(
            status_code=401,
            detail="Authentication failed"
        )

    new_ticket = QueueTicket(
        user_id=authenticated_user_id,
        office=request.office,
        status="Waiting"
    )

    db.add(new_ticket)
    db.commit()
    db.refresh(new_ticket)

    return new_ticket


@app.get(
    "/queue-tickets",
    response_model=list[QueueTicketResponse]
)
def get_all_queue_tickets(
    db: Session = Depends(get_db)
):

    return db.query(QueueTicket).order_by(
        QueueTicket.created_at
    ).all()


@app.get(
    "/queue-tickets/user/{user_id}",
    response_model=list[QueueTicketResponse]
)
def get_user_queue_tickets(
    user_id: int,
    db: Session = Depends(get_db)
):

    user = db.query(User).filter(
        User.user_id == user_id
    ).first()

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    return db.query(QueueTicket).filter(
        QueueTicket.user_id == user_id
    ).order_by(
        QueueTicket.created_at
    ).all()


@app.patch(
    "/queue-tickets/{ticket_id}/status",
    response_model=QueueTicketResponse
)
def update_queue_ticket_status(
    ticket_id: int,
    request: QueueStatusUpdate,
    db: Session = Depends(get_db)
):

    ticket = db.query(QueueTicket).filter(
        QueueTicket.ticket_id == ticket_id
    ).first()

    if not ticket:
        raise HTTPException(
            status_code=404,
            detail="Queue ticket not found"
        )

    allowed_statuses = [
        "Waiting",
        "Called",
        "Completed",
        "Cancelled"
    ]

    if request.status not in allowed_statuses:
        raise HTTPException(
            status_code=400,
            detail="Invalid queue status"
        )

    ticket.status = request.status

    db.commit()
    db.refresh(ticket)

    return ticket


@app.post(
    "/queue-tickets/call-next",
    response_model=QueueTicketResponse
)
def call_next_student(
    office: str,
    db: Session = Depends(get_db)
):

    ticket = db.query(QueueTicket).filter(
        QueueTicket.office == office,
        QueueTicket.status == "Waiting"
    ).order_by(
        QueueTicket.created_at
    ).first()

    if not ticket:
        raise HTTPException(
            status_code=404,
            detail="No waiting tickets for this office"
        )

    ticket.status = "Called"

    db.commit()
    db.refresh(ticket)

    return ticket
# -------------------------
# LIBRARY
# -------------------------

@app.post("/books", response_model=BookResponse)
def create_book(
    book: BookCreate,
    db: Session = Depends(get_db)
):
    new_book = Book(
        title=book.title,
        author=book.author,
        status=book.status
    )

    db.add(new_book)
    db.commit()
    db.refresh(new_book)

    return new_book


@app.get("/books", response_model=list[BookResponse])
def get_books(
    db: Session = Depends(get_db)
):
    return db.query(Book).all()


@app.post(
    "/library/borrow",
    response_model=BorrowTransactionResponse
)
def borrow_book(
    request: BorrowRequest,
    db: Session = Depends(get_db)
):

    book = db.query(Book).filter(
        Book.book_id == request.book_id
    ).first()

    if not book:
        raise HTTPException(
            status_code=404,
            detail="Book not found"
        )

    if book.status != "Available":
        raise HTTPException(
            status_code=400,
            detail="Book is not available"
        )

    if (
        request.fingerprint_template is None
        and request.rfid_uid is None
    ):
        raise HTTPException(
            status_code=400,
            detail="Fingerprint or RFID data is required"
        )

    authenticated_user_id = None

    # Fingerprint first
    if request.fingerprint_template is not None:

        fingerprint = db.query(
            FingerprintTemplate
        ).filter(
            FingerprintTemplate.template_hash
            == request.fingerprint_template
        ).first()

        if fingerprint:

            authenticated_user_id = fingerprint.user_id

            db.add(
                AuthenticationAttempt(
                    user_id=fingerprint.user_id,
                    service_id=None,
                    method="Fingerprint",
                    result="Success"
                )
            )

        else:

            db.add(
                AuthenticationAttempt(
                    user_id=None,
                    service_id=None,
                    method="Fingerprint",
                    result="Failed"
                )
            )

    # RFID fallback
    if (
        authenticated_user_id is None
        and request.rfid_uid is not None
    ):

        tag = db.query(RFIDTag).filter(
            RFIDTag.uid == request.rfid_uid
        ).first()

        if tag:

            authenticated_user_id = tag.user_id

            db.add(
                AuthenticationAttempt(
                    user_id=tag.user_id,
                    service_id=None,
                    method="RFID",
                    result="Success"
                )
            )

        else:

            db.add(
                AuthenticationAttempt(
                    user_id=None,
                    service_id=None,
                    method="RFID",
                    result="Failed"
                )
            )

    if authenticated_user_id is None:

        db.commit()

        raise HTTPException(
            status_code=401,
            detail="Authentication failed"
        )

    transaction = BorrowTransaction(
        user_id=authenticated_user_id,
        book_id=request.book_id,
        status="Borrowed"
    )

    book.status = "Borrowed"

    db.add(transaction)
    db.commit()
    db.refresh(transaction)

    return transaction


@app.post(
    "/library/return/{trans_id}",
    response_model=BorrowTransactionResponse
)
def return_book(
    trans_id: int,
    db: Session = Depends(get_db)
):

    transaction = db.query(BorrowTransaction).filter(
        BorrowTransaction.trans_id == trans_id
    ).first()

    if not transaction:
        raise HTTPException(
            status_code=404,
            detail="Borrow transaction not found"
        )

    if transaction.status == "Returned":
        raise HTTPException(
            status_code=400,
            detail="Book already returned"
        )

    book = db.query(Book).filter(
        Book.book_id == transaction.book_id
    ).first()

    transaction.status = "Returned"
    transaction.return_at = datetime.now()

    if book:
        book.status = "Available"

    db.commit()
    db.refresh(transaction)

    return transaction


@app.get(
    "/library/transactions",
    response_model=list[BorrowTransactionResponse]
)
def get_library_transactions(
    db: Session = Depends(get_db)
):
    return db.query(BorrowTransaction).all()


@app.get(
    "/library/transactions/user/{user_id}",
    response_model=list[BorrowTransactionResponse]
)
def get_user_library_transactions(
    user_id: int,
    db: Session = Depends(get_db)
):

    return db.query(BorrowTransaction).filter(
        BorrowTransaction.user_id == user_id
    ).all()
# -------------------------
# FACILITY ACCESS CONTROL
# -------------------------

@app.post(
    "/facility-access",
    response_model=FacilityAccessResponse
)
def request_facility_access(
    request: FacilityAccessRequest,
    db: Session = Depends(get_db)
):

    if (
        request.fingerprint_template is None
        and request.rfid_uid is None
    ):
        raise HTTPException(
            status_code=400,
            detail="Fingerprint or RFID data is required"
        )

    authenticated_user_id = None

    # Fingerprint first
    if request.fingerprint_template is not None:

        fingerprint = db.query(
            FingerprintTemplate
        ).filter(
            FingerprintTemplate.template_hash
            == request.fingerprint_template
        ).first()

        if fingerprint:

            authenticated_user_id = fingerprint.user_id

            db.add(
                AuthenticationAttempt(
                    user_id=fingerprint.user_id,
                    service_id=None,
                    method="Fingerprint",
                    result="Success"
                )
            )

        else:

            db.add(
                AuthenticationAttempt(
                    user_id=None,
                    service_id=None,
                    method="Fingerprint",
                    result="Failed"
                )
            )

    # RFID fallback
    if (
        authenticated_user_id is None
        and request.rfid_uid is not None
    ):

        tag = db.query(RFIDTag).filter(
            RFIDTag.uid == request.rfid_uid
        ).first()

        if tag:

            authenticated_user_id = tag.user_id

            db.add(
                AuthenticationAttempt(
                    user_id=tag.user_id,
                    service_id=None,
                    method="RFID",
                    result="Success"
                )
            )

        else:

            db.add(
                AuthenticationAttempt(
                    user_id=None,
                    service_id=None,
                    method="RFID",
                    result="Failed"
                )
            )

    if authenticated_user_id is None:

        db.commit()

        raise HTTPException(
            status_code=401,
            detail="Authentication failed"
        )

    # Prototype access decision
    access_status = "Granted"

    access_record = FacilityAccess(
        user_id=authenticated_user_id,
        facility=request.facility,
        status=access_status
    )

    db.add(access_record)
    db.commit()
    db.refresh(access_record)

    return access_record


@app.get(
    "/facility-access",
    response_model=list[FacilityAccessResponse]
)
def get_access_records(
    db: Session = Depends(get_db)
):
    return db.query(FacilityAccess).all()


@app.get(
    "/facility-access/user/{user_id}",
    response_model=list[FacilityAccessResponse]
)
def get_user_access_records(
    user_id: int,
    db: Session = Depends(get_db)
):

    return db.query(FacilityAccess).filter(
        FacilityAccess.user_id == user_id
    ).all()
# -------------------------
# HEALTH CENTER
# -------------------------

@app.post("/health/check-in")
def health_center_check_in(
    request: HealthCheckInRequest,
    db: Session = Depends(get_db)
):

    if (
        request.fingerprint_template is None
        and request.rfid_uid is None
    ):
        raise HTTPException(
            status_code=400,
            detail="Fingerprint or RFID data is required"
        )

    authenticated_user_id = None
    method_used = None

    # Fingerprint first
    if request.fingerprint_template is not None:

        fingerprint = db.query(
            FingerprintTemplate
        ).filter(
            FingerprintTemplate.template_hash
            == request.fingerprint_template
        ).first()

        if fingerprint:
            authenticated_user_id = fingerprint.user_id
            method_used = "Fingerprint"

            db.add(
                AuthenticationAttempt(
                    user_id=fingerprint.user_id,
                    service_id=None,
                    method="Fingerprint",
                    result="Success"
                )
            )

        else:
            db.add(
                AuthenticationAttempt(
                    user_id=None,
                    service_id=None,
                    method="Fingerprint",
                    result="Failed"
                )
            )

    # RFID fallback
    if (
        authenticated_user_id is None
        and request.rfid_uid is not None
    ):

        tag = db.query(RFIDTag).filter(
            RFIDTag.uid == request.rfid_uid
        ).first()

        if tag:
            authenticated_user_id = tag.user_id
            method_used = "RFID"

            db.add(
                AuthenticationAttempt(
                    user_id=tag.user_id,
                    service_id=None,
                    method="RFID",
                    result="Success"
                )
            )

        else:
            db.add(
                AuthenticationAttempt(
                    user_id=None,
                    service_id=None,
                    method="RFID",
                    result="Failed"
                )
            )

    if authenticated_user_id is None:
        db.commit()

        raise HTTPException(
            status_code=401,
            detail="Authentication failed"
        )

    medical_record = MedicalRecord(
        user_id=authenticated_user_id,
        visit_date=datetime.now(),
        diagnosis=None,
        notes=None
    )

    db.add(medical_record)
    db.flush()

    medical_queue_ticket = QueueTicket(
        user_id=authenticated_user_id,
        office="Health Center",
        status="Waiting"
    )

    db.add(medical_queue_ticket)
    db.commit()

    db.refresh(medical_record)
    db.refresh(medical_queue_ticket)

    return {
        "message": "Health center check-in successful",
        "user_id": authenticated_user_id,
        "authentication_method": method_used,
        "medical_record_id": medical_record.medical_record_id,
        "queue_ticket_id": medical_queue_ticket.ticket_id,
        "queue_status": medical_queue_ticket.status
    }


# -------------------------
# PHYSICIAN CONSULTATION
# -------------------------

@app.patch("/health/medical-records/{medical_record_id}")
def update_medical_record(
    medical_record_id: int,
    request: PhysicianConsultationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Physician"))
):
    if request.physician_id != current_user.user_id:
        raise HTTPException(
            status_code=403,
            detail="You cannot update medical records as another physician"
        )

    record = db.query(MedicalRecord).filter(
        MedicalRecord.medical_record_id == medical_record_id
    ).first()

    if not record:
        raise HTTPException(
            status_code=404,
            detail="Medical record not found"
        )

    physician_role = db.query(UserRole).join(
        Role,
        UserRole.role_id == Role.role_id
    ).filter(
        UserRole.user_id == request.physician_id,
        Role.name == "Physician"
    ).first()

    if not physician_role:
        raise HTTPException(
            status_code=403,
            detail="User is not authorized as a physician"
        )

    record.diagnosis = request.diagnosis
    record.notes = request.notes

    db.commit()
    db.refresh(record)

    return {
        "message": "Medical record updated",
        "medical_record_id": record.medical_record_id,
        "patient_user_id": record.user_id,
        "diagnosis": record.diagnosis,
        "notes": record.notes
    }


# -------------------------
# E-PRESCRIPTION
# -------------------------

@app.post(
    "/health/prescriptions",
    response_model=EPrescriptionResponse
)
def create_e_prescription(
    request: EPrescriptionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Physician"))
):
    if request.physician_id != current_user.user_id:
        raise HTTPException(
            status_code=403,
            detail="You cannot issue a prescription as another physician"
        )

    record = db.query(MedicalRecord).filter(
        MedicalRecord.medical_record_id
        == request.medical_record_id
    ).first()

    if not record:
        raise HTTPException(
            status_code=404,
            detail="Medical record not found"
        )

    physician_role = db.query(UserRole).join(
        Role,
        UserRole.role_id == Role.role_id
    ).filter(
        UserRole.user_id == request.physician_id,
        Role.name == "Physician"
    ).first()

    if not physician_role:
        raise HTTPException(
            status_code=403,
            detail="User is not authorized as a physician"
        )

    prescription = EPrescription(
        medical_record_id=request.medical_record_id,
        physician_id=request.physician_id,
        pharmacist_id=None,
        medication=request.medication,
        instructions=request.instructions,
        status="Pending",
        issued_at=datetime.now(),
        dispensed_at=None
    )

    db.add(prescription)
    db.commit()
    db.refresh(prescription)

    return prescription


@app.get(
    "/health/prescriptions",
    response_model=list[EPrescriptionResponse]
)
def get_prescriptions(
    db: Session = Depends(get_db)
):
    return db.query(EPrescription).all()


# -------------------------
# PHARMACY DISPENSING
# -------------------------

@app.post(
    "/health/prescriptions/{prescription_id}/dispense",
    response_model=EPrescriptionResponse
)
def dispense_prescription(
    prescription_id: int,
    request: DispensePrescriptionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Pharmacist"))
):
    if request.pharmacist_id != current_user.user_id:
        raise HTTPException(
            status_code=403,
            detail="You cannot dispense as another pharmacist"
        )
    prescription = db.query(EPrescription).filter(
        EPrescription.prescription_id == prescription_id
    ).first()

    if not prescription:
        raise HTTPException(
            status_code=404,
            detail="Prescription not found"
        )

    if prescription.status == "Dispensed":
        raise HTTPException(
            status_code=400,
            detail="Prescription already dispensed"
        )

    pharmacist_role = db.query(UserRole).join(
        Role,
        UserRole.role_id == Role.role_id
    ).filter(
        UserRole.user_id == request.pharmacist_id,
        Role.name == "Pharmacist"
    ).first()

    if not pharmacist_role:
        raise HTTPException(
            status_code=403,
            detail="User is not authorized as a pharmacist"
        )

    record = db.query(MedicalRecord).filter(
        MedicalRecord.medical_record_id
        == prescription.medical_record_id
    ).first()

    patient_user_id = record.user_id

    authenticated_user_id = None

    # Verify patient fingerprint
    if request.fingerprint_template is not None:

        fingerprint = db.query(
            FingerprintTemplate
        ).filter(
            FingerprintTemplate.template_hash
            == request.fingerprint_template
        ).first()

        if fingerprint:
            authenticated_user_id = fingerprint.user_id

    # RFID fallback
    if (
        authenticated_user_id is None
        and request.rfid_uid is not None
    ):

        tag = db.query(RFIDTag).filter(
            RFIDTag.uid == request.rfid_uid
        ).first()

        if tag:
            authenticated_user_id = tag.user_id

    if authenticated_user_id is None:

        raise HTTPException(
            status_code=401,
            detail="Patient authentication failed"
        )

    if authenticated_user_id != patient_user_id:

        raise HTTPException(
            status_code=403,
            detail="Authenticated user does not match prescription patient"
        )

    prescription.pharmacist_id = request.pharmacist_id
    prescription.status = "Dispensed"
    prescription.dispensed_at = datetime.now()

    db.commit()
    db.refresh(prescription)

    return prescription