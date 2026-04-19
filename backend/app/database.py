from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase
from sqlalchemy import text
from motor.motor_asyncio import AsyncIOMotorClient
from app.config import settings

# ─── PostgreSQL ───────────────────────────────────────────────────────────────
engine = create_async_engine(settings.DATABASE_URL, echo=settings.DEBUG)
AsyncSessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


async def get_db():
    """Dependency that yields a PostgreSQL async session."""
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()


async def init_db():
    """Create all tables on startup."""
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        await conn.execute(text(
            """
            ALTER TABLE users
            ADD COLUMN IF NOT EXISTS gender VARCHAR(20),
            ADD COLUMN IF NOT EXISTS dob DATE,
            ADD COLUMN IF NOT EXISTS address VARCHAR(255),
            ADD COLUMN IF NOT EXISTS mobile VARCHAR(20),
            ADD COLUMN IF NOT EXISTS blood_group VARCHAR(5),
            ADD COLUMN IF NOT EXISTS allergies TEXT,
            ADD COLUMN IF NOT EXISTS emergency_contact VARCHAR(255)
            """
        ))
        await conn.execute(text(
            """
            ALTER TABLE doctors
            ADD COLUMN IF NOT EXISTS clinic_latitude FLOAT,
            ADD COLUMN IF NOT EXISTS clinic_longitude FLOAT,
            ADD COLUMN IF NOT EXISTS bio TEXT,
            ADD COLUMN IF NOT EXISTS profile_image_url VARCHAR(255),
            ADD COLUMN IF NOT EXISTS average_rating FLOAT DEFAULT 0.0,
            ADD COLUMN IF NOT EXISTS total_reviews INTEGER DEFAULT 0,
            ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE,
            ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE
            """
        ))


# ─── MongoDB ──────────────────────────────────────────────────────────────────
mongo_client: AsyncIOMotorClient = None
mongo_db = None


def get_mongo_client() -> AsyncIOMotorClient:
    return mongo_client


def get_mongo_db():
    return mongo_db


async def connect_mongo():
    global mongo_client, mongo_db
    mongo_client = AsyncIOMotorClient(settings.MONGO_URL)
    mongo_db = mongo_client[settings.MONGO_DB]


async def close_mongo():
    global mongo_client
    if mongo_client:
        mongo_client.close()
