from fastapi import APIRouter

from ..domain.models import Expense

router = APIRouter(prefix="/expenses", tags=["expenses"])


@router.post("/", response_model=Expense)
def create_expense(expense: Expense) -> Expense:
    """Create a new expense."""
    return expense
