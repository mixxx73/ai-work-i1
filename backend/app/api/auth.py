from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from ..infrastructure.database import get_db
from ..infrastructure.repositories import SQLAlchemyUserRepository
from ..infrastructure.security import hash_password, verify_password, create_access_token, get_current_user
from ..domain.models import User

router = APIRouter(prefix="/auth", tags=["auth"])


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class SignupRequest(BaseModel):
    email: EmailStr
    name: str
    password: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


@router.post("/signup", response_model=Token)
def signup(payload: SignupRequest, db: Session = Depends(get_db)) -> Token:
    repo = SQLAlchemyUserRepository(db)
    # Optional pre-check to provide a 409 without raising IntegrityError
    if repo.get_by_email(payload.email):
        raise HTTPException(status_code=409, detail="Email already exists")
    pw_hash = hash_password(payload.password)
    from ..domain.models import User

    user = User(email=payload.email, name=payload.name)
    try:
        repo.add_with_password(user, pw_hash)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Email already exists")
    token = create_access_token(str(user.id))
    return Token(access_token=token)


@router.post("/login", response_model=Token)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> Token:
    repo = SQLAlchemyUserRepository(db)
    # Fetch raw row to access password_hash
    from ..infrastructure.orm import UserORM

    row = db.query(UserORM).filter(UserORM.email == payload.email).first()
    if not row or not row.password_hash or not verify_password(payload.password, row.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token(str(row.id))
    return Token(access_token=token)


@router.get("/me", response_model=User)
def read_me(current_user: User = Depends(get_current_user)) -> User:
    return current_user
