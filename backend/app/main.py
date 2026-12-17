from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.openapi.docs import get_swagger_ui_html
from fastapi.openapi.utils import get_openapi
from fastapi.staticfiles import StaticFiles
import swagger_ui_bundle

from backend.app.api.routes import router
from backend.app.core.config import settings

app = FastAPI(
    title=settings.app_name,
    description="Real time SMARD + Open Meteo grid, weather, and imbalance spread intelligence API",
    version="1.0.0",
    docs_url=None,
)

def custom_openapi():
    if app.openapi_schema:
        return app.openapi_schema
    schema = get_openapi(
        title=app.title,
        version=app.version,
        description=app.description,
        routes=app.routes,
        openapi_version="3.0.3",
    )
    app.openapi_schema = schema
    return app.openapi_schema

app.openapi = custom_openapi

app.mount(
    "/swagger-static",
    StaticFiles(directory=swagger_ui_bundle.swagger_ui_path),
    name="swagger-static",
)

@app.get("/docs", include_in_schema=False)
def custom_swagger_ui_html():
    return get_swagger_ui_html(
        openapi_url=app.openapi_url,
        title=f"{app.title} - Docs",
        swagger_js_url="/swagger-static/swagger-ui-bundle.js",
        swagger_css_url="/swagger-static/swagger-ui.css",
    )

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.cors_origins),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)
