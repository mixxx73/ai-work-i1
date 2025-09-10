from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter(prefix="/auth", tags=["auth"])


class Token(BaseModel):
    access_token: str


@router.post("/login", response_model=Token)
def login() -> Token:
    """Authenticate a user and return a dummy token."""
    return Token(access_token="dummy-token")
