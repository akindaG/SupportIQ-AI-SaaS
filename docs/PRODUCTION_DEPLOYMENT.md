# SupportIQ Production Deployment

## Deployment boundary

SupportIQ uses separate web and API runtimes.

```text
Browser
  |
  v
Vercel: React/Vite web app
  |
  | HTTPS + Bearer JWT
  v
Container host: FastAPI API
  |
  +-- Managed PostgreSQL
  +-- Managed Redis
  +-- OIDC/JWKS identity provider
```

The API is intentionally not bundled into the Vercel frontend deployment. Future ML inference dependencies such as XGBoost and model artifacts belong in a container runtime where memory, image size, startup behavior, and background processing can be controlled independently.

## Web deployment

The repository-root `vercel.json` builds only `apps/web` and configures SPA fallback routing.

Production environment variables:

```text
VITE_APP_ENV=production
VITE_API_BASE_URL=https://<api-host>
VITE_AUTH_MODE=oidc
VITE_OIDC_AUTHORITY=https://<identity-provider>
VITE_OIDC_CLIENT_ID=<public-client-id>
VITE_OIDC_SCOPE=openid profile email
VITE_OIDC_REDIRECT_URI=https://<web-host>
VITE_OIDC_POST_LOGOUT_REDIRECT_URI=https://<web-host>
```

The OIDC web client must be configured as a public authorization-code client with PKCE. Never place a client secret in `VITE_*` variables because Vite exposes them to the browser bundle.

## API deployment

Deploy `apps/api/Dockerfile` to a managed container platform. Configure:

```text
SUPPORTIQ_ENVIRONMENT=production
SUPPORTIQ_AUTH_MODE=oidc
SUPPORTIQ_DATABASE_URL=postgresql+asyncpg://...
SUPPORTIQ_REDIS_URL=redis://...
SUPPORTIQ_CORS_ORIGINS=https://<web-host>
SUPPORTIQ_OIDC_ISSUER=https://<identity-provider>/
SUPPORTIQ_OIDC_AUDIENCE=<api-audience>
SUPPORTIQ_OIDC_JWKS_URL=https://<identity-provider>/.well-known/jwks.json
SUPPORTIQ_OIDC_ALGORITHMS=RS256
```

The API startup command applies Alembic migrations before starting Uvicorn. For higher-scale production environments, migrations should later move into a dedicated release job to avoid multiple replicas racing during startup.

## Managed PostgreSQL

Use a dedicated production database and require TLS. Keep the database URL only in the API runtime secret store. Do not expose database credentials to the React application.

Before promoting a release:

```bash
alembic -c apps/api/alembic.ini upgrade head
```

The CI pipeline also verifies that the migration chain can downgrade to base and re-upgrade to head against PostgreSQL.

## OIDC configuration checklist

The identity provider must allow exactly the production callback/logout URLs used by the web app. The API validates token signature, issuer, audience, expiry, issued-at time, and subject using the provider JWKS endpoint.

Production readiness requires a real end-to-end login test, `/v1/me` request, organization creation, and tenant-scoped ticket request before Phase 1 is considered closed.

## CORS

Production CORS should contain explicit web origins only. Do not use `*` with authenticated browser requests.

## Health checks

Use:

```text
GET /health/live
GET /health/ready
```

The liveness endpoint verifies the process is running. Readiness verifies the database path before traffic should be routed to the API instance.

## Secrets

Never commit:

- database passwords
- Redis credentials
- private OIDC secrets
- signing keys
- service-role keys
- production `.env` files
- ML artifacts containing private training data

## Promotion sequence

1. CI passes for backend and frontend.
2. Apply database migrations.
3. Deploy API.
4. Verify `/health/live` and `/health/ready`.
5. Deploy the web application with the production API URL.
6. Complete a real OIDC login.
7. Verify `/v1/me` and workspace creation.
8. Create and retrieve a ticket from the authenticated workspace.
9. Confirm another organization cannot access that ticket.

Only after these checks should the environment be treated as a shared production/staging system.
