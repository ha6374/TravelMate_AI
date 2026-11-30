import logging

logger = logging.getLogger("travelmate.google_api")


QUOTA_MESSAGE = (
    "Google Maps API usage limit has been reached. "
    "This service is temporarily unavailable. Please try again after the quota resets."
)

UNAVAILABLE_MESSAGE = (
    "Google Maps service is temporarily unavailable. Please try again later."
)


def get_google_api_error(response, provider="Google Maps"):
    try:
        data = response.json()
    except ValueError:
        data = {}

    error = data.get("error", {}) if isinstance(data, dict) else {}
    top_status = str(data.get("status", "")).lower() if isinstance(data, dict) else ""
    error_text = str(error).lower()
    status_text = str(error.get("status", "")).lower()
    message_text = str(error.get("message", "")).lower()

    quota_indicators = (
        "resource_exhausted",
        "dailylimitexceeded",
        "over_daily_limit",
        "over_query_limit",
        "ratelimitexceeded",
        "user_rate_limit_exceeded",
        "quota_exceeded",
        "quota",
        "rate limit",
    )

    if (
        response.status_code == 429
        or any(term in error_text for term in quota_indicators)
        or any(term in status_text for term in quota_indicators)
        or any(term in message_text for term in quota_indicators)
        or any(term in top_status for term in quota_indicators)
    ):
        logger.warning("%s API quota/rate limit reached.", provider)
        return RuntimeError(QUOTA_MESSAGE)

    logger.error(
        "%s API request failed: HTTP %s",
        provider,
        response.status_code
    )
    return RuntimeError(UNAVAILABLE_MESSAGE)
