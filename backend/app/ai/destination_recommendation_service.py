from typing import List, Dict, Any, Optional
from app.ai.gemini_client import gemini_client

class DestinationRecommendationService:
    """
    Module 1: Destination Recommendations
    Suggests high-affinity destinations based on budget, party type, mood, season.
    """
    CURATED_DESTINATIONS = [
        {
            "id": 1,
            "name": "Jaipur, Rajasthan",
            "country": "India",
            "state": "Rajasthan",
            "tagline": "The Royal Pink City of Forts and Palaces",
            "description": "Immerse in royal heritage, grand Amber Fort, Hawa Mahal, bustling Johari Bazaar, and authentic Rajasthani thalis.",
            "best_time_to_visit": "October to March",
            "average_daily_cost": 2500,
            "tags": ["heritage", "architecture", "food", "photography", "shopping"],
            "image_url": "https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=800&q=80",
            "rating": 4.8,
            "latitude": 26.9124,
            "longitude": 75.7873
        },
        {
            "id": 2,
            "name": "Goa (North & South)",
            "country": "India",
            "state": "Goa",
            "tagline": "Sun-kissed Beaches and Portuguese Charm",
            "description": "Golden sand beaches, ancient churches in Old Goa, water sports, vibrant shacks, and laid-back coastal serenity.",
            "best_time_to_visit": "November to February",
            "average_daily_cost": 3500,
            "tags": ["beach", "party", "watersports", "relaxation", "seafood"],
            "image_url": "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=800&q=80",
            "rating": 4.7,
            "latitude": 15.2993,
            "longitude": 74.1240
        },
        {
            "id": 3,
            "name": "Varanasi, Uttar Pradesh",
            "country": "India",
            "state": "Uttar Pradesh",
            "tagline": "Spiritual Capital of Ancient India",
            "description": "Witness the spellbinding Ganga Aarti at Dashashwamedh Ghat, historic boat rides at sunrise, and ancient cobblestone lanes.",
            "best_time_to_visit": "October to March",
            "average_daily_cost": 1800,
            "tags": ["spiritual", "culture", "heritage", "photography", "street_food"],
            "image_url": "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=800&q=80",
            "rating": 4.9,
            "latitude": 25.3176,
            "longitude": 82.9739
        },
        {
            "id": 4,
            "name": "Munnar, Kerala",
            "country": "India",
            "state": "Kerala",
            "tagline": "Rolling Tea Plantations and Misty Peaks",
            "description": "Verdant emerald tea hills, Eravikulam National Park, waterfalls, spice gardens, and crisp mountain breeze.",
            "best_time_to_visit": "September to May",
            "average_daily_cost": 2800,
            "tags": ["nature", "mountains", "relaxation", "honeymoon", "wildlife"],
            "image_url": "https://images.unsplash.com/photo-1593693397690-362cb9666fc2?auto=format&fit=crop&w=800&q=80",
            "rating": 4.8,
            "latitude": 10.0889,
            "longitude": 77.0595
        },
        {
            "id": 5,
            "name": "Manali & Solang Valley",
            "country": "India",
            "state": "Himachal Pradesh",
            "tagline": "Himalayan Thrills and Alpine Meadows",
            "description": "Snow-capped peaks, paragliding in Solang Valley, Rohtang Pass, Old Manali cafes, and apple orchards.",
            "best_time_to_visit": "October to June",
            "average_daily_cost": 3200,
            "tags": ["adventure", "snow", "mountains", "trekking", "backpacking"],
            "image_url": "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=800&q=80",
            "rating": 4.7,
            "latitude": 32.2432,
            "longitude": 77.1892
        },
        {
            "id": 6,
            "name": "Udaipur, Rajasthan",
            "country": "India",
            "state": "Rajasthan",
            "tagline": "City of Lakes and Romantic Palaces",
            "description": "Lake Pichola boat cruises, majestic City Palace, Jagmandir, rooftop lakeside dining, and artistic heritage.",
            "best_time_to_visit": "September to March",
            "average_daily_cost": 3000,
            "tags": ["romance", "heritage", "lakes", "luxury", "culture"],
            "image_url": "https://images.unsplash.com/photo-1615836245337-f5b9b2303f10?auto=format&fit=crop&w=800&q=80",
            "rating": 4.9,
            "latitude": 24.5854,
            "longitude": 73.7125
        }
    ]

    @classmethod
    def get_recommendations(
        cls,
        budget: Optional[float] = None,
        tag: Optional[str] = None,
        party_type: Optional[str] = None,
        query: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        results = list(cls.CURATED_DESTINATIONS)

        if budget:
            results = [d for d in results if d["average_daily_cost"] * 3 <= budget * 1.2]
            if not results:
                results = list(cls.CURATED_DESTINATIONS)

        if tag and tag.lower() != "all":
            results = [d for d in results if any(tag.lower() in t.lower() for t in d["tags"])]
            if not results:
                results = list(cls.CURATED_DESTINATIONS)

        if query:
            q = query.lower()
            filtered = [d for d in results if q in d["name"].lower() or q in d["description"].lower() or any(q in t for t in d["tags"])]
            if filtered:
                results = filtered

        return results
