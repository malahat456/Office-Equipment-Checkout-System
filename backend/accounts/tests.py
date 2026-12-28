import re

from django.core import mail
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from .models import User


class LogoutAndPasswordResetTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username="employee",
            email="employee@example.com",
            full_name="Employee",
            role="employee",
            password="OldPass123!"
        )

    def login(self, password):
        return self.client.post(
            "/api/accounts/login/",
            {"email": self.user.email, "password": password},
            format="json"
        )

    def test_logout_revokes_token_on_server(self):
        token = self.login("OldPass123!").data["token"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token}")

        self.assertEqual(
            self.client.get("/api/accounts/profile/").status_code, 200
        )
        self.assertEqual(
            self.client.post("/api/accounts/logout/").status_code, 200
        )
        self.assertEqual(
            self.client.get("/api/accounts/profile/").status_code, 401
        )

    @override_settings(FRONTEND_URL="http://localhost:3000")
    def test_emailed_reset_link_sets_new_password_once(self):
        self.client.post(
            "/api/accounts/password-reset/",
            {"email": self.user.email},
            format="json"
        )

        match = re.search(
            r"http://localhost:3000/reset-password/([^/\s]+)/([^/\s]+)/",
            mail.outbox[0].body
        )
        self.assertIsNotNone(match)
        payload = {
            "uid": match.group(1),
            "token": match.group(2),
            "new_password": "Fresh-Secret-482",
            "confirm_password": "Fresh-Secret-482",
        }

        first = self.client.post(
            "/api/accounts/password-reset/confirm/", payload, format="json"
        )
        second = self.client.post(
            "/api/accounts/password-reset/confirm/", payload, format="json"
        )

        self.assertEqual(first.status_code, 200)
        self.assertEqual(second.status_code, 400)
        self.assertEqual(self.login("OldPass123!").status_code, 400)
        self.assertEqual(self.login("Fresh-Secret-482").status_code, 200)
