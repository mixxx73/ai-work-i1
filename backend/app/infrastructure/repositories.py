from typing import Dict, Iterable, Optional
from uuid import UUID

from ..domain.models import Expense, Group, User
from ..domain.repositories import (
    ExpenseRepository,
    GroupRepository,
    UserRepository,
)


class InMemoryUserRepository(UserRepository):
    def __init__(self) -> None:
        self.users: Dict[UUID, User] = {}

    def add(self, user: User) -> None:
        self.users[user.id] = user

    def get(self, user_id: UUID) -> Optional[User]:
        return self.users.get(user_id)


class InMemoryGroupRepository(GroupRepository):
    def __init__(self) -> None:
        self.groups: Dict[UUID, Group] = {}

    def add(self, group: Group) -> None:
        self.groups[group.id] = group

    def add_member(self, group_id: UUID, user_id: UUID) -> None:
        group = self.groups[group_id]
        group.members.append(user_id)

    def list_for_user(self, user_id: UUID) -> Iterable[Group]:
        return [g for g in self.groups.values() if user_id in g.members]


class InMemoryExpenseRepository(ExpenseRepository):
    def __init__(self) -> None:
        self.expenses: Dict[UUID, Expense] = {}

    def add(self, expense: Expense) -> None:
        self.expenses[expense.id] = expense

    def list_for_group(self, group_id: UUID) -> Iterable[Expense]:
        return [e for e in self.expenses.values() if e.group_id == group_id]
