from datetime import datetime
from typing import List, Optional
from uuid import UUID, uuid4

from pydantic import BaseModel


class User(BaseModel):
    id: UUID = uuid4()
    email: str
    name: str


class Group(BaseModel):
    id: UUID = uuid4()
    name: str
    members: List[UUID] = []


class Expense(BaseModel):
    id: UUID = uuid4()
    group_id: UUID
    payer_id: UUID
    amount: float
    created_at: datetime = datetime.utcnow()
    description: Optional[str] = None
