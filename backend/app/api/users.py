from fastapi import APIRouter

from ..domain.models import User

router = APIRouter(prefix="/users", tags=["users"])


@router.post("/", response_model=User)
def create_user(user: User) -> User:
    """Create a new user.

    This endpoint is a placeholder that simply echoes the payload.
    """
    return user
