import logging
from sqlalchemy import inspect, text
from app.core.config import settings
from app.core.database import engine, Base
# Import all models to ensure metadata is complete
import app.models  # noqa

logger = logging.getLogger("travelmate.migrate")

def run_db_migrations():
    """
    Applies non-destructive schema migrations to the existing database.
    Preserves all existing data (users, trips, expenses, etc.)
    and safely adds any missing columns or new tables.
    """
    logger.info("Checking and applying database schema migrations...")
    inspector = inspect(engine)
    existing_tables = inspector.get_table_names()

    with engine.connect() as conn:
        # 1. Update users table if missing new columns
        if "users" in existing_tables:
            columns = [col["name"] for col in inspector.get_columns("users")]
            
            if "is_verified" not in columns:
                logger.info("Adding column 'is_verified' to users table")
                conn.execute(text("ALTER TABLE users ADD COLUMN is_verified BOOLEAN DEFAULT 0"))
                if settings.allow_demo_account:
                    # Mark existing demo user as verified in development only
                    conn.execute(text("UPDATE users SET is_verified = 1 WHERE email = 'demo@travelmate.ai'"))
                conn.commit()

            if "is_phone_verified" not in columns:
                logger.info("Adding column 'is_phone_verified' to users table")
                conn.execute(text("ALTER TABLE users ADD COLUMN is_phone_verified BOOLEAN DEFAULT 0"))
                conn.commit()

            if "failed_login_attempts" not in columns:
                logger.info("Adding column 'failed_login_attempts' to users table")
                conn.execute(text("ALTER TABLE users ADD COLUMN failed_login_attempts INTEGER DEFAULT 0"))
                conn.commit()

            if "locked_until" not in columns:
                logger.info("Adding column 'locked_until' to users table")
                conn.execute(text("ALTER TABLE users ADD COLUMN locked_until DATETIME DEFAULT NULL"))
                conn.commit()

            if "token_version" not in columns:
                logger.info("Adding column 'token_version' to users table")
                conn.execute(text("ALTER TABLE users ADD COLUMN token_version INTEGER DEFAULT 0"))
                conn.commit()

            # Ensure phone column index exists
            indexes = [idx["name"] for idx in inspector.get_indexes("users")]
            if "ix_users_phone" not in indexes:
                try:
                    conn.execute(text("CREATE UNIQUE INDEX IF NOT EXISTS ix_users_phone ON users (phone) WHERE phone IS NOT NULL"))
                    conn.commit()
                except Exception as e:
                    logger.warning(f"Could not create unique index on phone: {e}")

    # 2. Create any missing new tables (email_verification_tokens, password_reset_tokens, otp_verifications, refresh_tokens)
    Base.metadata.create_all(bind=engine)
    logger.info("Database schema migration completed successfully.")

if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    run_db_migrations()
