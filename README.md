# Expense Settlement Service

This repository provides a skeleton for an expense splitting application.
It demonstrates a FastAPI backend designed with domain-driven design (DDD)
principles, a TypeScript client library, a minimal frontend, and Terraform
infrastructure configuration.

## Directory Structure

- `backend/` – FastAPI service and domain logic
- `client/` – TypeScript client library targeting the API
- `frontend/` – Example TypeScript frontend consuming the client library
- `infra/` – Infrastructure as code using Terraform
- `docs/` – Project documentation

## Local Development

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

### Client Library

```bash
cd client
npm install
npm test
```

### Frontend

```bash
cd frontend
npm test
```

## Testing

Run all checks from the repository root:

```bash
python -m pytest backend/tests
npm --prefix client test
npm --prefix frontend test
```

## Security Considerations

- Use environment variables for secrets and database credentials.
- Configure authentication and authorization for all endpoints.
- Apply least privilege to infrastructure resources.

## Documentation

Additional docs are available in the `docs/` directory.
