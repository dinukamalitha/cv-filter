"""Create database tables for local/dev use.

This starter uses `Base.metadata.create_all` for simplicity. Before you
have real data to preserve, swap this out for Alembic migrations -- see
README "Next steps".
"""
from apps.api.db import Base, engine
from apps.api.models import orm  # noqa: F401  (import registers models on Base)


def main() -> None:
    Base.metadata.create_all(bind=engine)
    print("Database tables created.")


if __name__ == "__main__":
    main()
