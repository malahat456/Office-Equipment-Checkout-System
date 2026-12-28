
import base64
import binascii
import re

from html import escape

from django.conf import settings
from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError
from django.core.mail import EmailMultiAlternatives
from django.utils.encoding import force_bytes, force_str
from django.utils.http import (
    urlsafe_base64_encode,
    urlsafe_base64_decode,
)

from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.authtoken.models import Token

from .models import User
from .serializers import (
    SignupSerializer,
    PasswordResetRequestSerializer,
    PasswordResetConfirmSerializer,
)


class SignupView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = SignupSerializer(data=request.data)

        if serializer.is_valid():
            serializer.save()
            return Response(
                {"message": "Account created successfully. Please login."},
                status=status.HTTP_201_CREATED,
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST,
        )


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get("email", "").strip().lower()
        password = request.data.get("password", "")

        user = User.objects.filter(email__iexact=email).first()

        if not user:
            return Response(
                {"error": "Invalid email or password."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        authenticated_user = authenticate(
            username=user.username,
            password=password,
        )

        if authenticated_user is None:
            return Response(
                {"error": "Invalid email or password."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        token, _ = Token.objects.get_or_create(
            user=authenticated_user,
        )

        return Response(
            {
                "token": token.key,
                "user": {
                    "id": authenticated_user.id,
                    "full_name": authenticated_user.full_name,
                    "email": authenticated_user.email,
                    "role": authenticated_user.role,
                },
            },
            status=status.HTTP_200_OK,
        )


class ProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user

        return Response(
            {
                "id": user.id,
                "full_name": user.full_name,
                "email": user.email,
                "role": user.role,
            },
            status=status.HTTP_200_OK,
        )


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        Token.objects.filter(user=request.user).delete()

        return Response(
            {"message": "Logout successful."},
            status=status.HTTP_200_OK,
        )


class PasswordResetRequestView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = PasswordResetRequestSerializer(
            data=request.data,
        )

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST,
            )

        email = serializer.validated_data["email"].strip().lower()
        user = User.objects.filter(email__iexact=email).first()

        if user:
            uid = urlsafe_base64_encode(
                force_bytes(user.pk)
            )

            # Generate Django's original reset token.
            original_token = default_token_generator.make_token(user)

            # Encode the token into URL-safe Base64.
            encoded_token = (
                base64.urlsafe_b64encode(
                    original_token.encode("utf-8")
                )
                .decode("ascii")
                .rstrip("=")
            )

            frontend_url = getattr(
                settings,
                "FRONTEND_URL",
                "",
            ).rstrip("/")

            if not frontend_url:
                return Response(
                    {"error": "Frontend URL is not configured."},
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR,
                )

            reset_link = (
                f"{frontend_url}/reset-password/{uid}/{encoded_token}/"
            )

            subject = "EquipTrack Password Reset"
            greeting = escape(user.full_name or user.email)

            text_message = (
                f"Hello {user.full_name or user.email},\n\n"
                "We received a request to reset your EquipTrack password.\n\n"
                "Open this link to set a new password:\n\n"
                f"{reset_link}\n\n"
                "If you did not request this password reset, "
                "please ignore this email.\n\n"
                "EquipTrack Team"
            )

            html_message = f"""
            <!DOCTYPE html>
            <html>
              <body>
                <h2>EquipTrack Password Reset</h2>

                <p>Hello {greeting},</p>

                <p>
                  We received a request to reset your
                  EquipTrack password.
                </p>

                <p>
                  <a href="{escape(reset_link, quote=True)}">
                    Reset My Password
                  </a>
                </p>

                <p>If the button does not work, copy this link:</p>

                <p>{escape(reset_link)}</p>

                <p>
                  If you did not request this password reset,
                  please ignore this email.
                </p>

                <p>EquipTrack Team</p>
              </body>
            </html>
            """

            email_message = EmailMultiAlternatives(
                subject=subject,
                body=text_message,
                from_email=settings.DEFAULT_FROM_EMAIL,
                to=[user.email],
            )

            email_message.attach_alternative(
                html_message,
                "text/html",
            )

            email_message.send(fail_silently=False)

            # The console email backend wraps long lines, which breaks the
            # link. Print it whole so it can be opened during local testing.
            if settings.DEBUG and settings.EMAIL_BACKEND.endswith(
                "console.EmailBackend"
            ):
                print(f"\nPASSWORD RESET LINK: {reset_link}\n", flush=True)

        return Response(
            {
                "message": (
                    "If an account exists with this email, "
                    "a password reset link has been sent."
                )
            },
            status=status.HTTP_200_OK,
        )


class PasswordResetConfirmView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = PasswordResetConfirmSerializer(
            data=request.data,
        )

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST,
            )

        uidb64 = serializer.validated_data["uid"].strip()
        encoded_token = serializer.validated_data["token"].strip()
        new_password = serializer.validated_data["new_password"]

        # Validate URL-safe Base64 characters.
        if (
            not uidb64
            or not encoded_token
            or not re.fullmatch(r"[A-Za-z0-9_-]+", encoded_token)
        ):
            return Response(
                {"error": "Invalid or expired reset link."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Decode the Base64URL token.
        try:
            padding = "=" * (-len(encoded_token) % 4)

            token_bytes = base64.b64decode(
                encoded_token + padding,
                altchars=b"-_",
                validate=True,
            )

            original_token = token_bytes.decode("utf-8")

            # Django's generated token contains URL-safe characters.
            if not re.fullmatch(r"[A-Za-z0-9_-]+", original_token):
                raise ValueError("Invalid decoded token.")

        except (
            ValueError,
            UnicodeDecodeError,
            binascii.Error,
            TypeError,
        ):
            return Response(
                {"error": "Invalid or expired reset link."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Decode UID.
        try:
            decoded_uid = urlsafe_base64_decode(uidb64)
            uid = force_str(decoded_uid)

        except (
            TypeError,
            ValueError,
            OverflowError,
            UnicodeDecodeError,
            binascii.Error,
        ):
            return Response(
                {"error": "Invalid or expired reset link."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Find the account.
        try:
            user = User.objects.get(pk=uid)

        except (User.DoesNotExist, ValueError, TypeError):
            return Response(
                {"error": "Invalid or expired reset link."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Verify the original Django token.
        token_is_valid = default_token_generator.check_token(
            user,
            original_token,
        )

        if not token_is_valid:
            return Response(
                {"error": "Invalid or expired reset link."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Validate new password against Django password validators.
        try:
            validate_password(new_password, user=user)

        except ValidationError as error:
            return Response(
                {"error": error.messages},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Save new password.
        user.set_password(new_password)
        user.save(update_fields=["password"])

        # Invalidate all existing login tokens.
        Token.objects.filter(user=user).delete()

        return Response(
            {"message": "Password reset successfully."},
            status=status.HTTP_200_OK,
        )
