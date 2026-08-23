# SupportIQ SaaS API

The API is a clean multi-tenant FastAPI service. It does not depend on the academic `NLP_Group_35` repository at runtime.

## Local development

From the repository root:

```bash
docker compose up --build
```

The API container automatically applies Alembic migrations before starting. API documentation is available at `http://localhost:8000/docs`.

## Development bootstrap

Development authentication is intentionally isolated from production auth. Create a local workspace:

```bash
curl -X POST http://localhost:8000/v1/dev/bootstrap \
  -H 'Content-Type: application/json' \
  -d '{"organization_name":"Acme Support","user_name":"Admin","email":"admin@example.com"}'
```

Use the returned identifiers on tenant-protected requests:

```bash
curl http://localhost:8000/v1/tickets \
  -H 'X-Organization-ID: <organization-id>' \
  -H 'X-User-ID: <user-id>'
```

Production configuration rejects `SUPPORTIQ_AUTH_MODE=development`. The development header flow will be replaced by the OIDC/JWT adapter before production access is enabled.

## Migrations

Run migrations manually when developing outside Docker:

```bash
cd apps/api
alembic upgrade head
```
