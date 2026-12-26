import os
from datetime import datetime, timedelta, timezone

import jwt
from dotenv import load_dotenv
from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from database import SessionLocal
from models import User, UserRole, Role

load_dotenv()

SECRET_KEY = os.getenv("JWT_SECRET_KEY")
if not SECRET_KEY or len(SECRET_KEY) < 32:
    raise RuntimeError("A strong JWT_SECRET_KEY is required")

ALGORITHM = "HS256"
TOKEN_EXPIRE_MINUTES = 30

bearer_scheme = OAuth2PasswordBearer(
    tokenUrl="authenticate"
)


def get_security_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def create_access_token(user_id: int):
    now = datetime.now(timezone.utc)

    payload = {
        "sub": str(user_id),
        "iat": now,
        "exp": now + timedelta(minutes=TOKEN_EXPIRE_MINUTES),
        "iss": "aau-biopass"
    }

    return jwt.encode(
        payload,
        SECRET_KEY,
        algorithm=ALGORITHM
    )


def get_current_user(
    token: str = Depends(bearer_scheme),
    db: Session = Depends(get_security_db)
):
    error = HTTPException(
        status_code=401,
        detail="Invalid or expired access token",
        headers={"WWW-Authenticate": "Bearer"}
    )

    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM],
            issuer="aau-biopass",
            options={"require": ["sub", "exp", "iat", "iss"]}
        )

        user_id = int(payload["sub"])
        if user_id <= 0:
            raise ValueError("Invalid user ID")

    except (jwt.PyJWTError, ValueError, TypeError, KeyError):
        raise error

    user = db.query(User).filter(
        User.user_id == user_id
    ).first()

    if user is None:
        raise error

    return user


def require_role(role_name: str):
    def check_role(
        current_user: User = Depends(get_current_user),
        db: Session = Depends(get_security_db)
    ):
        assigned_role = db.query(UserRole).join(
            Role,
            UserRole.role_id == Role.role_id
        ).filter(
            UserRole.user_id == current_user.user_id,
            Role.name == role_name
        ).first()

        if assigned_role is None:
            raise HTTPException(
                status_code=403,
                detail=f"{role_name} role required"
            )

        return current_user

    return check_role
