from functools import lru_cache

from sqlalchemy import MetaData, Table, create_engine
from sqlalchemy.engine import Engine


def mesin(url: str) -> Engine:
    # Drizzle/pg-style URL in env; SQLAlchemy needs the psycopg driver name.
    return create_engine(url.replace("postgres://", "postgresql+psycopg://", 1), pool_pre_ping=True)


@lru_cache
def _tabel(engine: Engine, nama: str) -> Table:
    # Drizzle owns the schema; the worker only reflects, never runs DDL.
    return Table(nama, MetaData(), autoload_with=engine)


def tabel(engine: Engine, nama: str) -> Table:
    return _tabel(engine, nama)
