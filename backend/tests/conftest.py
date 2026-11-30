import os
import tempfile

# Configure the test environment before application imports.
test_db_path = os.path.join(
    tempfile.gettempdir(),
    f"travelmate_test_{os.getpid()}.db"
)

os.environ["ENVIRONMENT"] = "test"
os.environ["DEBUG"] = "False"
os.environ["SMTP_HOST"] = ""
os.environ["SMTP_USERNAME"] = ""
os.environ["SMTP_PASSWORD"] = ""
os.environ["ENABLE_DEMO_ACCOUNT"] = "True"
os.environ["DATABASE_URL"] = f"sqlite:///{test_db_path}"
os.environ["JWT_SECRET_KEY"] = (
    "TravelMate-Test-Only-Secret-Key-2026-Do-Not-Use-In-Production"
)


def pytest_sessionfinish(session, exitstatus):
    """Close the test database and remove temporary SQLite files."""
    from pathlib import Path
    from app.core.database import engine

    engine.dispose()

    db_file = Path(test_db_path)
    for suffix in ("", "-wal", "-shm"):
        candidate = Path(f"{db_file}{suffix}")
        if candidate.exists():
            candidate.unlink()
