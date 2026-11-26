import logging
import httpx
from abc import ABC, abstractmethod
from typing import Dict, Any
from app.core.config import settings

logger = logging.getLogger("travelmate.sms_service")


class BaseSMSProvider(ABC):
    @abstractmethod
    async def send_otp(self, phone: str, otp: str, purpose: str = "password_reset") -> Dict[str, Any]:
        """Sends OTP to the provided phone number."""
        pass


class TwilioSMSProvider(BaseSMSProvider):
    async def send_otp(self, phone: str, otp: str, purpose: str = "password_reset") -> Dict[str, Any]:
        if not (settings.TWILIO_ACCOUNT_SID and settings.TWILIO_AUTH_TOKEN and settings.TWILIO_FROM_NUMBER):
            logger.error("Twilio SMS configuration is incomplete.")
            return {
                "delivered": False,
                "is_dev_mode": False,
                "provider": "twilio",
                "error": "SMS provider configuration is incomplete.",
                "message": "SMS delivery unavailable."
            }

        url = f"https://api.twilio.com/2010-04-01/Accounts/{settings.TWILIO_ACCOUNT_SID}/Messages.json"
        body_text = f"Your TravelMate AI verification code is {otp}. Valid for {settings.OTP_EXPIRE_MINUTES} minutes. Never share this OTP with anyone."

        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                res = await client.post(
                    url,
                    data={
                        "To": phone,
                        "From": settings.TWILIO_FROM_NUMBER,
                        "Body": body_text
                    },
                    auth=(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN)
                )
            if res.status_code in (200, 201):
                data = res.json()
                logger.info("Twilio SMS sent successfully (SID=%s)", data.get("sid"))
                return {
                    "delivered": True,
                    "is_dev_mode": False,
                    "provider": "twilio",
                    "provider_message_id": data.get("sid"),
                    "message": "OTP successfully delivered."
                }
            logger.error("Twilio SMS delivery failed with status %s", res.status_code)
            return {
                "delivered": False,
                "is_dev_mode": False,
                "provider": "twilio",
                "error": "SMS provider rejected the delivery request.",
                "message": "SMS delivery failed."
            }
        except Exception as e:
            logger.error("Twilio SMS request error: %s", type(e).__name__)
            return {
                "delivered": False,
                "is_dev_mode": False,
                "provider": "twilio",
                "error": "SMS delivery service is currently unavailable.",
                "message": "SMS delivery failed."
            }


class Fast2SMSSMSProvider(BaseSMSProvider):
    async def send_otp(self, phone: str, otp: str, purpose: str = "password_reset") -> Dict[str, Any]:
        if not settings.SMS_API_KEY:
            logger.error("Fast2SMS configuration is incomplete.")
            return {
                "delivered": False,
                "is_dev_mode": False,
                "provider": "fast2sms",
                "error": "SMS provider configuration is incomplete.",
                "message": "SMS delivery unavailable."
            }

        url = "https://www.fast2sms.com/dev/bulkV2"
        cleaned_number = phone.replace("+91", "").replace(" ", "").replace("-", "")

        headers = {
            "authorization": settings.SMS_API_KEY,
            "Content-Type": "application/json"
        }
        payload = {
            "variables_values": otp,
            "route": "otp",
            "numbers": cleaned_number
        }

        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                res = await client.post(url, json=payload, headers=headers)
            if res.status_code == 200:
                data = res.json()
                if data.get("return") is True:
                    logger.info("Fast2SMS OTP dispatched (request_id=%s)", data.get("request_id"))
                    return {
                        "delivered": True,
                        "is_dev_mode": False,
                        "provider": "fast2sms",
                        "provider_message_id": data.get("request_id"),
                        "message": "OTP successfully delivered."
                    }
                logger.error("Fast2SMS rejected OTP dispatch")
                return {
                    "delivered": False,
                    "is_dev_mode": False,
                    "provider": "fast2sms",
                    "error": "SMS provider rejected the delivery request.",
                    "message": "SMS delivery failed."
                }
            logger.error("Fast2SMS API failed with status %s", res.status_code)
            return {
                "delivered": False,
                "is_dev_mode": False,
                "provider": "fast2sms",
                "error": "SMS provider returned an error.",
                "message": "SMS delivery failed."
            }
        except Exception as e:
            logger.error("Fast2SMS request error: %s", type(e).__name__)
            return {
                "delivered": False,
                "is_dev_mode": False,
                "provider": "fast2sms",
                "error": "SMS delivery service is currently unavailable.",
                "message": "SMS delivery failed."
            }


class DevConsoleSMSProvider(BaseSMSProvider):
    async def send_otp(self, phone: str, otp: str, purpose: str = "password_reset") -> Dict[str, Any]:
        if not settings.is_development:
            logger.error("SMS delivery failed: no SMS provider configured in non-development environment.")
            return {
                "delivered": False,
                "is_dev_mode": False,
                "provider": "unconfigured",
                "error": "SMS provider is not configured.",
                "message": "SMS delivery service is not configured."
            }
        logger.info("[DEV_MODE_SMS_SIMULATION] Simulated OTP dispatch (purpose=%s)", purpose)
        return {
            "delivered": False,
            "is_dev_mode": True,
            "provider": "console_dev",
            "dev_otp": otp if settings.DEBUG else None,
            "message": "Development mode: SMS credentials not set. OTP simulated."
        }


def get_sms_provider() -> BaseSMSProvider:
    provider_name = (settings.SMS_PROVIDER or "console").lower().strip()
    if provider_name == "twilio" and settings.TWILIO_ACCOUNT_SID:
        return TwilioSMSProvider()
    elif provider_name == "fast2sms" and settings.SMS_API_KEY:
        return Fast2SMSSMSProvider()
    else:
        return DevConsoleSMSProvider()


sms_provider_instance = get_sms_provider()
