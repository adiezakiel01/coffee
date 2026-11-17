# backend/tests/conftest.py
import bcrypt
import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker

from app.auth import create_access_token
from app.config import settings
from app.database import Base, get_db
from app.limiter import limiter
from app.main import app

TEST_DATABASE_URL = settings.database_url.rsplit("/", 1)[0] + "/coffee_tracker_test"

TEST_OWNER_PASSWORD = "test-owner-password"
# rounds=4 is bcrypt's minimum: fast for tests, and only ever used in tests.
_TEST_PASSWORD_HASH = bcrypt.hashpw(
    TEST_OWNER_PASSWORD.encode(), bcrypt.gensalt(rounds=4)
).decode()


@pytest.fixture(autouse=True)
def auth_settings(monkeypatch):
    """Deterministic auth config for every test, independent of any .env."""
    monkeypatch.setattr(
        settings, "jwt_secret", "test-secret-used-only-by-the-test-suite-0123456789"
    )
    monkeypatch.setattr(settings, "owner_password_hash", _TEST_PASSWORD_HASH)
    monkeypatch.setattr(settings, "access_token_expire_days", 30)


@pytest.fixture(autouse=True)
def reset_rate_limits():
    """The limiter keeps in-memory counters for the whole test run. Reset them
    so one test's requests never count against another test's limit."""
    limiter.reset()
    yield


@pytest.fixture
def owner_password():
    return TEST_OWNER_PASSWORD


@pytest_asyncio.fixture(scope="function")
async def test_engine():
    engine = create_async_engine(TEST_DATABASE_URL)
    yield engine
    await engine.dispose()


@pytest_asyncio.fixture(scope="function", autouse=True)
async def setup_database(test_engine):
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


@pytest_asyncio.fixture
async def db_session(test_engine):
    session_factory = async_sessionmaker(bind=test_engine, expire_on_commit=False)
    async with session_factory() as session:
        yield session


@pytest_asyncio.fixture(autouse=True)
async def override_dependency(test_engine):
    session_factory = async_sessionmaker(bind=test_engine, expire_on_commit=False)

    async def override_get_db():
        async with session_factory() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    yield
    app.dependency_overrides.clear()


@pytest_asyncio.fixture
async def client(auth_settings):
    """Authenticated as the owner. The default for tests that write data."""
    transport = ASGITransport(app=app)
    headers = {"Authorization": f"Bearer {create_access_token()}"}
    async with AsyncClient(
        transport=transport, base_url="http://test", headers=headers
    ) as ac:
        yield ac


@pytest_asyncio.fixture
async def anon_client(auth_settings):
    """No token: behaves like a stranger visiting the public site."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac
