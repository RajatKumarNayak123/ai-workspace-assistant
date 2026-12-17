import smtplib
import ssl
from email.message import EmailMessage

from app.config.settings import settings


class EmailService:

    @staticmethod
    def send_email(
        to_email: str,
        subject: str,
        body: str,
    ) -> None:

        message = EmailMessage()

        message["From"] = settings.SMTP_EMAIL
        message["To"] = to_email
        message["Subject"] = subject

        message.set_content(body)

        with smtplib.SMTP_SSL(
            settings.SMTP_HOST,
            settings.SMTP_PORT,
            context=ssl.create_default_context(),
            timeout=20,
        ) as server:

            server.login(
                settings.SMTP_EMAIL,
                settings.SMTP_PASSWORD,
            )

            server.send_message(message)