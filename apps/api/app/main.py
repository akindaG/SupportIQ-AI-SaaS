from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import development, identity, organizations, system, tickets
from app.core.config import get_settings


def create_app() -> FastAPI:
    settings = get_settings()
    application = FastAPI(
        title=settings.app_name,
        version="0.2.0",
        description="Multi-tenant API for SupportIQ AI SaaS",
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "X-Organization-ID", "X-User-ID"],
    )

    application.include_router(system.router)
    application.include_router(identity.router)
    application.include_router(organizations.router)
    application.include_router(tickets.router)
    if settings.auth_mode == "development":
        application.include_router(development.router)

    @application.get("/", tags=["system"])
    async def root() -> dict[str, str]:
        return {
            "service": "SupportIQ AI SaaS API",
            "version": "0.2.0",
            "environment": settings.environment,
        }

    return application


app = create_app()
