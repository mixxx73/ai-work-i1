from fastapi import APIRouter

from ..domain.models import Group

router = APIRouter(prefix="/groups", tags=["groups"])


@router.post("/", response_model=Group)
def create_group(group: Group) -> Group:
    """Create a new group."""
    return group
