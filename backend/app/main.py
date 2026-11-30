import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.database import engine, Base, SessionLocal
from app.core.migrate import run_db_migrations
from app.api.v1 import api_v1_router
from app.models.user import User, UserPreference
from app.models.destination import Destination
from app.core.security import get_password_hash
from app.ai.destination_recommendation_service import DestinationRecommendationService

# Configure logging
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("travelmate.main")

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Initializing TravelMate AI Engine...")
    # 1. Run migrations safely
    run_db_migrations()

    # 2. Database seeding
    db = SessionLocal()
    try:
        # Production security: deactivate any existing default demo account.
        if not settings.allow_demo_account:
            existing_demo_user = db.query(User).filter(
                User.email == "demo@travelmate.ai"
            ).first()
            if existing_demo_user and existing_demo_user.is_active:
                existing_demo_user.is_active = False
                db.commit()

        if settings.allow_demo_account:
            demo_user = db.query(User).filter(User.email == "demo@travelmate.ai").first()
            if not demo_user:
                demo_user = User(
                    email="demo@travelmate.ai",
                    hashed_password=get_password_hash("password123"),
                    full_name="Alex Traveler",
                    phone="+919876543210",
                    role="traveler",
                    is_active=True,
                    is_verified=True,
                    is_phone_verified=True,
                    avatar_url="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80"
                )
                db.add(demo_user)
                db.commit()
                db.refresh(demo_user)

                pref = UserPreference(
                    user_id=demo_user.id,
                    travel_style="balanced",
                    diet_preference="vegetarian",
                    default_budget_level="moderate",
                    language="en",
                    theme="light"
                )
                db.add(pref)
                db.commit()
                logger.info("Default demo traveler seeded for development mode.")
            else:
                # Ensure demo user is active & verified in development mode
                if not demo_user.is_verified or not demo_user.is_active or demo_user.phone != "+919876543210":
                    demo_user.is_verified = True
                    demo_user.is_active = True
                    demo_user.phone = "+919876543210"
                    db.commit()

        # Seed curated Indian destinations if table empty
        if db.query(Destination).count() == 0:
            for d in DestinationRecommendationService.CURATED_DESTINATIONS:
                dest_model = Destination(
                    name=d["name"],
                    country=d["country"],
                    state=d["state"],
                    description=d["description"],
                    best_time_to_visit=d["best_time_to_visit"],
                    average_daily_cost=float(d["average_daily_cost"]),
                    tags=d["tags"],
                    image_url=d["image_url"],
                    rating=d["rating"],
                    latitude=d["latitude"],
                    longitude=d["longitude"]
                )
                db.add(dest_model)
            db.commit()
            logger.info("Curated Indian destinations seeded successfully.")
    except Exception as e:
        logger.error(f"Error during startup data initialization: {e}")
    finally:
        db.close()

    yield
    logger.info("TravelMate AI Engine shutdown complete.")

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Explore Smarter. Travel Better. Complete AI-Powered Real-Time Travel Assistance Platform.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    lifespan=lifespan
)

# CORS setup: specific origins for browser security compliance
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount API Router
app.include_router(api_v1_router, prefix=settings.API_V1_STR)

@app.get("/")
def root():
    return {
        "platform": settings.PROJECT_NAME,
        "tagline": "Explore Smarter. Travel Better.",
        "version": "1.0.0",
        "status": "operational",
        "documentation": "/docs",
        "api_v1": settings.API_V1_STR
    }
