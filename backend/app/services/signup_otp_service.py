import hashlib
import secrets
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.config.settings import settings
from app.models.signup_otp import SignupOTP
from app.models.user import User
from app.models.workspace import Workspace
from app.repositories.user_repository import UserRepository
from app.security.password import hash_password
from app.core.exceptions.business_exception import BusinessException
from app.services.email_service import EmailService


class SignupOTPService:

    @staticmethod
    def _hash_otp(otp: str) -> str:
        return hashlib.sha256(otp.encode("utf-8")).hexdigest()

    @staticmethod
    def _ensure_utc(value):
        if value.tzinfo is None:
            return value.replace(tzinfo=timezone.utc)
        return value.astimezone(timezone.utc)

    @staticmethod
    def _send_otp(pending: SignupOTP, db: Session):
        otp = f"{secrets.randbelow(1_000_000):06d}"
        now = datetime.now(timezone.utc)

        pending.otp_hash = SignupOTPService._hash_otp(otp)
        pending.otp_expires_at = now + timedelta(
            minutes=settings.PASSWORD_RESET_OTP_EXPIRE_MINUTES
        )
        pending.otp_last_sent_at = now
        pending.otp_attempts = 0

        db.flush()

        EmailService.send_email(
            to_email=pending.email,
            subject="AI Workspace Assistant - Signup Verification OTP",
            body=(
                f"Hello {pending.full_name},\n\n"
                f"Your signup verification OTP is: {otp}\n\n"
                f"This OTP is valid for "
                f"{settings.PASSWORD_RESET_OTP_EXPIRE_MINUTES} minutes.\n\n"
                "If you did not request this signup, please ignore this email.\n\n"
                "AI Workspace Assistant"
            ),
        )

    @staticmethod
    def request_signup_otp(db: Session, request):

        existing_user = UserRepository.get_by_email(db, request.email)

        if existing_user:
            raise BusinessException("Email already registered.")

        pending = (
            db.query(SignupOTP)
            .filter(SignupOTP.email == request.email)
            .first()
        )

        now = datetime.now(timezone.utc)

        if pending:
            last_sent = SignupOTPService._ensure_utc(
                pending.otp_last_sent_at
            )
            elapsed = (now - last_sent).total_seconds()
            cooldown = settings.PASSWORD_RESET_OTP_COOLDOWN_SECONDS

            if elapsed < cooldown:
                remaining = max(1, int(cooldown - elapsed))
                raise BusinessException(
                    f"Please wait {remaining} seconds before requesting another OTP."
                )

            pending.full_name = request.full_name
            pending.password_hash = hash_password(request.password)

        else:
            pending = SignupOTP(
                full_name=request.full_name,
                email=request.email,
                password_hash=hash_password(request.password),
                otp_hash="",
                otp_expires_at=now,
                otp_attempts=0,
                otp_last_sent_at=now,
            )
            db.add(pending)

        try:
            SignupOTPService._send_otp(pending, db)
            db.commit()
        except Exception:
            db.rollback()
            raise BusinessException(
                "Unable to send verification email. Please try again."
            )

        return {
            "message": "Signup verification OTP sent to your email."
        }

    @staticmethod
    def resend_otp(db: Session, email: str):

        pending = (
            db.query(SignupOTP)
            .filter(SignupOTP.email == email)
            .first()
        )

        if not pending:
            raise BusinessException(
                "Signup request not found. Please register again."
            )

        now = datetime.now(timezone.utc)
        last_sent = SignupOTPService._ensure_utc(
            pending.otp_last_sent_at
        )

        elapsed = (now - last_sent).total_seconds()
        cooldown = settings.PASSWORD_RESET_OTP_COOLDOWN_SECONDS

        if elapsed < cooldown:
            remaining = max(1, int(cooldown - elapsed))
            raise BusinessException(
                f"Please wait {remaining} seconds before requesting another OTP."
            )

        try:
            SignupOTPService._send_otp(pending, db)
            db.commit()
        except Exception:
            db.rollback()
            raise BusinessException(
                "Unable to resend verification email. Please try again."
            )

        return {"message": "A new signup verification OTP has been sent."}

    @staticmethod
    def verify_otp(db: Session, email: str, otp: str):

        pending = (
            db.query(SignupOTP)
            .filter(SignupOTP.email == email)
            .first()
        )

        if not pending:
            raise BusinessException(
                "Signup request not found. Please register again."
            )

        now = datetime.now(timezone.utc)
        expires_at = SignupOTPService._ensure_utc(
            pending.otp_expires_at
        )

        if now > expires_at:
            db.delete(pending)
            db.commit()
            raise BusinessException(
                "OTP has expired. Please register again."
            )

        if pending.otp_attempts >= settings.PASSWORD_RESET_MAX_OTP_ATTEMPTS:
            db.delete(pending)
            db.commit()
            raise BusinessException(
                "Maximum OTP attempts reached. Please register again."
            )

        if SignupOTPService._hash_otp(otp) != pending.otp_hash:
            pending.otp_attempts += 1

            if pending.otp_attempts >= settings.PASSWORD_RESET_MAX_OTP_ATTEMPTS:
                db.delete(pending)
                db.commit()
                raise BusinessException(
                    "Maximum OTP attempts reached. Please register again."
                )

            remaining = (
                settings.PASSWORD_RESET_MAX_OTP_ATTEMPTS
                - pending.otp_attempts
            )
            db.commit()
            raise BusinessException(
                f"Invalid OTP. {remaining} attempts remaining."
            )

        if UserRepository.get_by_email(db, email):
            db.delete(pending)
            db.commit()
            raise BusinessException("Email already registered.")

        user = User(
            full_name=pending.full_name,
            email=pending.email,
            password=pending.password_hash,
        )

        workspace = Workspace(
            name="My Workspace",
            description="Your personal workspace.",
            owner=user,
        )

        try:
            db.add(user)
            db.add(workspace)
            db.delete(pending)
            db.commit()
            db.refresh(user)
        except Exception:
            db.rollback()
            raise BusinessException(
                "Account creation failed. Please try again."
            )

        return {
            "message": "Email verified and account created successfully.",
            "user": {
                "id": user.id,
                "full_name": user.full_name,
                "email": user.email,
            },
        }
