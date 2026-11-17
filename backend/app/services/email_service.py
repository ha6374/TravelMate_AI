import logging
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import Dict, Any, Optional
from app.core.config import settings

logger = logging.getLogger("travelmate.email_service")

class EmailService:
    @classmethod
    def is_smtp_configured(cls) -> bool:
        return bool(settings.SMTP_HOST and settings.SMTP_USERNAME and settings.SMTP_PASSWORD)

    @classmethod
    def _send_smtp(cls, to_email: str, subject: str, html_body: str, plain_body: str) -> Dict[str, Any]:
        """Sends an actual email via configured SMTP server."""
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = f"{settings.SMTP_FROM_NAME} <{settings.SMTP_FROM_EMAIL}>"
        msg["To"] = to_email

        msg.attach(MIMEText(plain_body, "plain"))
        msg.attach(MIMEText(html_body, "html"))

        try:
            with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as server:
                if settings.SMTP_USE_TLS:
                    server.starttls()
                server.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
                server.send_message(msg)
            logger.info(f"Email successfully delivered via SMTP to {to_email}")
            return {
                "delivered": True,
                "is_dev_mode": False,
                "provider": "smtp",
                "message": f"Verification email delivered to {to_email}"
            }
        except Exception as e:
            logger.error(f"Failed to deliver email via SMTP to {to_email}: {e}")
            raise RuntimeError(f"SMTP delivery error: {str(e)}")

    @classmethod
    def send_verification_email(cls, to_email: str, full_name: str, token: str) -> Dict[str, Any]:
        verify_url = f"{settings.FRONTEND_URL}/verify-email?token={token}"
        subject = "Verify Your TravelMate AI Account"
        
        plain_body = f"""Hello {full_name},

Welcome to TravelMate AI — Explore Smarter. Travel Better.

Please verify your email address by visiting the link below:
{verify_url}

This link will expire in {settings.EMAIL_VERIFICATION_EXPIRE_HOURS} hours.

If you did not sign up for TravelMate AI, please ignore this email.
"""

        html_body = f"""
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background-color: #F8FAFC; border-radius: 16px;">
            <div style="background: linear-gradient(135deg, #0F172A 0%, #1E3A8A 100%); padding: 32px; border-radius: 12px; text-align: center; color: white;">
                <h1 style="margin: 0; font-size: 26px; font-weight: 800;">TravelMate AI</h1>
                <p style="margin: 8px 0 0 0; color: #38BDF8; font-size: 14px;">Explore Smarter. Travel Better.</p>
            </div>
            <div style="background: white; padding: 32px; border-radius: 12px; margin-top: 16px; border: 1px solid #E2E8F0;">
                <h2 style="color: #0F172A; font-size: 20px; margin-top: 0;">Welcome, {full_name}!</h2>
                <p style="color: #475569; font-size: 15px; line-height: 1.6;">
                    Thank you for joining TravelMate AI. To activate your account and start personalizing your travel journeys, please verify your email address.
                </p>
                <div style="text-align: center; margin: 32px 0;">
                    <a href="{verify_url}" style="background-color: #2563EB; color: white; padding: 14px 28px; border-radius: 8px; text-decoration: none; font-weight: 700; font-size: 15px; display: inline-block;">
                        Verify Email Address
                    </a>
                </div>
                <p style="color: #64748B; font-size: 13px; line-height: 1.5;">
                    Or copy and paste this link in your browser:<br>
                    <a href="{verify_url}" style="color: #2563EB; word-break: break-all;">{verify_url}</a>
                </p>
                <hr style="border: none; border-top: 1px solid #E2E8F0; margin: 24px 0;" />
                <p style="color: #94A3B8; font-size: 12px; margin: 0;">
                    This link expires in {settings.EMAIL_VERIFICATION_EXPIRE_HOURS} hours. If you did not create an account, no further action is required.
                </p>
            </div>
        </div>
        """

        if cls.is_smtp_configured():
            return cls._send_smtp(to_email, subject, html_body, plain_body)
        else:
            logger.info(
                f"[DEV_MODE_EMAIL_SIMULATION] SMTP not configured. Simulating verification email.\n"
                f"  Recipient: {to_email}\n"
                f"  Subject: {subject}\n"
                f"  Verification URL: {verify_url}\n"
                f"  Token: {token}"
            )
            return {
                "delivered": False,
                "is_dev_mode": True,
                "provider": "console_dev",
                "verification_url": verify_url if settings.DEBUG else None,
                "message": "Development mode: SMTP credentials not set. Verification link logged to server console."
            }

    @classmethod
    def send_password_reset_email(cls, to_email: str, full_name: str, token: str) -> Dict[str, Any]:
        reset_url = f"{settings.FRONTEND_URL}/reset-password?token={token}"
        subject = "Reset Your TravelMate AI Password"
        
        plain_body = f"""Hello {full_name},

We received a request to reset your TravelMate AI account password.

Click the link below to set a new password:
{reset_url}

This link will expire in {settings.PASSWORD_RESET_EXPIRE_MINUTES} minutes.

If you did not request a password reset, please secure your account immediately.
"""

        html_body = f"""
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background-color: #F8FAFC; border-radius: 16px;">
            <div style="background: linear-gradient(135deg, #0F172A 0%, #1E3A8A 100%); padding: 32px; border-radius: 12px; text-align: center; color: white;">
                <h1 style="margin: 0; font-size: 26px; font-weight: 800;">TravelMate AI</h1>
                <p style="margin: 8px 0 0 0; color: #38BDF8; font-size: 14px;">Explore Smarter. Travel Better.</p>
            </div>
            <div style="background: white; padding: 32px; border-radius: 12px; margin-top: 16px; border: 1px solid #E2E8F0;">
                <h2 style="color: #0F172A; font-size: 20px; margin-top: 0;">Password Reset Request</h2>
                <p style="color: #475569; font-size: 15px; line-height: 1.6;">
                    Hello {full_name}, we received a request to reset your TravelMate AI account password. Click the button below to choose a new password.
                </p>
                <div style="text-align: center; margin: 32px 0;">
                    <a href="{reset_url}" style="background-color: #DC2626; color: white; padding: 14px 28px; border-radius: 8px; text-decoration: none; font-weight: 700; font-size: 15px; display: inline-block;">
                        Reset Password
                    </a>
                </div>
                <p style="color: #64748B; font-size: 13px; line-height: 1.5;">
                    Link: <a href="{reset_url}" style="color: #2563EB; word-break: break-all;">{reset_url}</a>
                </p>
                <hr style="border: none; border-top: 1px solid #E2E8F0; margin: 24px 0;" />
                <p style="color: #94A3B8; font-size: 12px; margin: 0;">
                    This link expires in {settings.PASSWORD_RESET_EXPIRE_MINUTES} minutes. If you did not request this, you can safely ignore this email.
                </p>
            </div>
        </div>
        """

        if cls.is_smtp_configured():
            return cls._send_smtp(to_email, subject, html_body, plain_body)
        else:
            logger.info(
                f"[DEV_MODE_EMAIL_SIMULATION] SMTP not configured. Simulating password reset email.\n"
                f"  Recipient: {to_email}\n"
                f"  Subject: {subject}\n"
                f"  Reset URL: {reset_url}\n"
                f"  Token: {token}"
            )
            return {
                "delivered": False,
                "is_dev_mode": True,
                "provider": "console_dev",
                "reset_url": reset_url if settings.DEBUG else None,
                "message": "Development mode: SMTP credentials not set. Password reset link logged to server console."
            }

    @classmethod
    def send_password_changed_notification(cls, to_email: str, full_name: str) -> Dict[str, Any]:
        subject = "Your TravelMate AI Password Was Changed"
        plain_body = f"Hello {full_name},\n\nYour password for TravelMate AI was successfully changed. If you did not make this change, please contact support immediately."
        html_body = f"""
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background-color: #F8FAFC;">
            <div style="background: white; padding: 32px; border-radius: 12px; border: 1px solid #E2E8F0;">
                <h2 style="color: #0F172A;">Security Alert: Password Changed</h2>
                <p style="color: #475569;">Hello {full_name}, your TravelMate AI account password was successfully updated.</p>
                <p style="color: #DC2626; font-size: 13px;">If you did not make this change, please reset your password immediately or reach out to support.</p>
            </div>
        </div>
        """
        if cls.is_smtp_configured():
            return cls._send_smtp(to_email, subject, html_body, plain_body)
        else:
            logger.info(f"[DEV_MODE_EMAIL_SIMULATION] Password changed notification simulated for {to_email}")
            return {"delivered": False, "is_dev_mode": True, "provider": "console_dev"}
