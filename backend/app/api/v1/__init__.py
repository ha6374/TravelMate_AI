from fastapi import APIRouter
from app.api.v1.auth import router as auth_router
from app.api.v1.users import router as users_router
from app.api.v1.trips import router as trips_router
from app.api.v1.chat import router as chat_router
from app.api.v1.discovery import router as discovery_router
from app.api.v1.weather import router as weather_router
from app.api.v1.routes import router as routes_router
from app.api.v1.budget import router as budget_router
from app.api.v1.safety import router as safety_router
from app.api.v1.proactive import router as proactive_router
from app.api.v1.after_travel import router as after_travel_router
from app.api.v1.health import router as health_router

api_v1_router = APIRouter()
api_v1_router.include_router(auth_router)
api_v1_router.include_router(users_router)
api_v1_router.include_router(trips_router)
api_v1_router.include_router(chat_router)
api_v1_router.include_router(discovery_router)
api_v1_router.include_router(weather_router)
api_v1_router.include_router(routes_router)
api_v1_router.include_router(budget_router)
api_v1_router.include_router(safety_router)
api_v1_router.include_router(proactive_router)
api_v1_router.include_router(after_travel_router)
api_v1_router.include_router(health_router)
