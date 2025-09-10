from fastapi import FastAPI

from .api import auth, expenses, groups, users

app = FastAPI(title="Expense Service")

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(groups.router)
app.include_router(expenses.router)


@app.get("/")
def read_root() -> dict[str, str]:
    return {"status": "ok"}
