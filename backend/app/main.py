from contextlib import asynccontextmanager
from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from app.auth import owner_or_read_only
from app.database import engine
from app.limiter import limiter
from app.routers import beans, brews, brew_parameters, analytics, chat, bags, auth


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with engine.begin():
        print("Database connection established")
    yield
    await engine.dispose()
    print("Database connection closed")


app = FastAPI(
    title="Coffee brew tracker",
    description="Track and analyse your pour-over coffee brewing sessions",
    version="0.1.0",
    lifespan=lifespan,
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "https://coffee-navy-pi.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

protected = [Depends(owner_or_read_only)]

app.include_router(beans.router, dependencies=protected)
app.include_router(brews.router, dependencies=protected)
app.include_router(brew_parameters.router, dependencies=protected)
app.include_router(analytics.router, dependencies=protected)
app.include_router(chat.router, dependencies=protected)
app.include_router(bags.router, dependencies=protected)

app.include_router(auth.router)


# /health is a server-side alias for /status. Do not call /health from the browser.
# The browser must use /status to avoid uBlock Origin + EasyPrivacy blocking
# of ||onrender.com/health, which would block all /health* requests and
# prevent the frontend from waking up. See fix/easyprivacy-health-and-analytics.
@app.get("/health", include_in_schema=False)
async def health_check():
    return {"status": "ok", "service": "coffee brew tracker"}


@app.get("/status")
async def status():
    return {"status": "ok", "service": "coffee brew tracker"}
