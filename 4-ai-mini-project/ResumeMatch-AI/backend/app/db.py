from datetime import datetime, timezone
from sqlalchemy import JSON, Boolean, DateTime, Integer, String, Text, create_engine, inspect, text
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, sessionmaker
from . import config


def normalize_url(url: str) -> str:
    for prefix in ("postgres://", "postgresql://"):
        if url.startswith(prefix):
            return "postgresql+psycopg://" + url[len(prefix):]
    return url


url = normalize_url(config.DATABASE_URL)
if url.startswith("sqlite"):
    engine = create_engine(url, connect_args={"check_same_thread": False})
else:
    # prepare_threshold=None keeps Supabase's transaction pooler happy
    engine = create_engine(url, pool_pre_ping=True, connect_args={"prepare_threshold": None})
SessionLocal = sessionmaker(engine, expire_on_commit=False)


def now():
    return datetime.now(timezone.utc)


class Base(DeclarativeBase):
    pass


class Analysis(Base):
    __tablename__ = "analyses"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[str] = mapped_column(String(64), index=True, default="local")  # Supabase user id
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    filename: Mapped[str] = mapped_column(String(300), default="")
    job_title: Mapped[str] = mapped_column(String(300), default="")
    company: Mapped[str] = mapped_column(String(300), default="")
    category: Mapped[str] = mapped_column(String(100), default="")
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False)
    score: Mapped[int] = mapped_column(Integer, default=0)
    result: Mapped[dict] = mapped_column(JSON)
    resume_text: Mapped[str] = mapped_column(Text, default="")  # redacted text only
    jd: Mapped[str] = mapped_column(Text, default="")
    improvements: Mapped[dict | None] = mapped_column(JSON, nullable=True)


class Version(Base):
    __tablename__ = "resume_versions"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[str] = mapped_column(String(64), index=True, default="local")  # Supabase user id
    name: Mapped[str] = mapped_column(String(200))
    template: Mapped[str] = mapped_column(String(50), default="modern")
    data: Mapped[dict] = mapped_column(JSON)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now, onupdate=now)


class Application(Base):
    __tablename__ = "applications"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[str] = mapped_column(String(64), index=True, default="local")  # Supabase user id
    company: Mapped[str] = mapped_column(String(300))
    role: Mapped[str] = mapped_column(String(300))
    status: Mapped[str] = mapped_column(String(50), default="Saved")
    applied_on: Mapped[str] = mapped_column(String(20), default="")
    link: Mapped[str] = mapped_column(String(1000), default="")
    notes: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class Profile(Base):
    __tablename__ = "profile"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[str] = mapped_column(String(64), index=True, default="local")  # Supabase user id
    data: Mapped[dict] = mapped_column(JSON)


TABLES = ("analyses", "resume_versions", "applications", "profile")


def migrate(eng=None):
    """Tiny upgrade step for databases created before login existed: add user_id (old rows become 'local')."""
    eng = eng or engine
    insp = inspect(eng)
    with eng.begin() as conn:
        for t in TABLES:
            if t in insp.get_table_names() and "user_id" not in {c["name"] for c in insp.get_columns(t)}:
                conn.execute(text(f"ALTER TABLE {t} ADD COLUMN user_id VARCHAR(64) NOT NULL DEFAULT 'local'"))
            conn.execute(text(f"CREATE INDEX IF NOT EXISTS ix_{t}_user_id ON {t} (user_id)"))


def lock_down_postgres(eng=None):
    """Supabase exposes every table in the public schema through its REST API using the PUBLIC anon key.
    Turning Row Level Security on (with no policy for anon) makes that route return nothing. Safe to repeat."""
    eng = eng or engine
    if eng.dialect.name != "postgresql":
        return
    for t in TABLES:
        try:
            with eng.begin() as conn:
                conn.execute(text(f"ALTER TABLE public.{t} ENABLE ROW LEVEL SECURITY"))
        except Exception as e:  # never stop the app from starting because of this; supabase/rls.sql does it too
            print(f"warning: could not enable RLS on {t}: {type(e).__name__}")


def init_db():
    Base.metadata.create_all(engine)
    migrate()
    lock_down_postgres()
