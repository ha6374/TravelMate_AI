import logging
import httpx
from abc import ABC, abstractmethod
from typing import Dict, Any, Optional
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
            raise ValueError("Twilio credentials (ACCOUNT_SID, AUTH_TOKEN, FROM_NUMBER) are incomplete.")

        url = f"https://api.twilio.com/2010-04-01/Accounts/{settings.TWILIO_ACCOUNT_SID}/Messages.json"
        body_text = f"Your TravelMate AI verification code is {otp}. Valid for {settings.OTP_EXPIRE_MINUTES} minutes. Never share this OTP with anyone."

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
                logger.info(f"Twilio SMS sent successfully to {phone}, SID: {data.get('sid')}")
                return {
                    "delivered": True,
                    "is_dev_mode": False,
                    "provider": "twilio",
                    "provider_message_id": data.get("sid"),
                    "message": f"OTP successfully delivered to {phone}"
                }
            else:
                logger.error(f"Twilio SMS failed with status {res.status_code}: {res.text}")
                raise RuntimeError(f"Twilio API error: {res.text}")

class Fast2SMSSMSProvider(BaseSMSProvider):
    async def send_otp(self, phone: str, otp: str, purpose: str = "password_reset") -> Dict[str, Any]:
        if not settings.SMS_API_KEY:
            raise ValueError("Fast2SMS API Key is missing.")

        url = "https://www.fast2sms.com/dev/bulkV2"
        # Indian phone numbers stripped of +91 for Fast2SMS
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

        async with httpx.AsyncClient(timeout=10.0) as client:
            res = await client.post(url, json=payload, headers=headers)
            if res.status_code == 200:
                data = res.json()
                if data.get("return") is True:
                    logger.info(f"Fast2SMS OTP sent to {cleaned_number}")
                    return {
                        "delivered": True,
                        "is_dev_mode": False,
                        "provider": "fast2sms",
                        "provider_message_id": data.get("request_id"),
                        "message": f"OTP successfully delivered to {phone}"
                    }
                else:
                    raise RuntimeError(f"Fast2SMS rejected dispatch: {data.get('message')}")
            else:
                raise RuntimeError(f"Fast2SMS API failed: {res.text}")

class DevConsoleSMSProvider(BaseSMSProvider):
    async def send_otp(self, phone: str, otp: str, purpose: str = "password_reset") -> Dict[str, Any]:
        logger.info(
            f"[DEV_MODE_SMS_SIMULATION] Live SMS credentials not set or provider=console.\n"
            f"  Recipient Phone: {phone}\n"
            f"  Purpose: {purpose}\n"
            f"  Secure 6-Digit OTP: {otp}\n"
            f"  Validity: {settings.OTP_EXPIRE_MINUTES} minutes"
        )
        return {
            "delivered": False,
            "is_dev_mode": True,
            "provider": "console_dev",
            "dev_otp": otp if settings.DEBUG else None,
            "message": "Development mode: SMS credentials not set. OTP logged to server console for testing."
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
