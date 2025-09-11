from fastapi import FastAPI

from .api import auth, expenses, groups, users
from .infrastructure.database import engine
from .infrastructure.orm import Base

app = FastAPI(title="Expense Service")

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(groups.router)
app.include_router(expenses.router)


@app.get("/")
def read_root() -> dict[str, str]:
    return {"status": "ok"}


@app.on_event("startup")
def on_startup() -> None:
    # Create database tables if they do not exist.
    Base.metadata.create_all(bind=engine)
