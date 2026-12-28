from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import User
from inventory.models import Equipment
from .models import LoanRequest, RequestHistory


class LoanRequestPermissionAndWorkflowTests(TestCase):
    client_class = APIClient

    @classmethod
    def setUpTestData(cls):
        cls.employee = User.objects.create_user(
            username="employee1",
            email="employee1@example.com",
            full_name="Employee One",
            role="employee",
            password="TestPass123!"
        )
        cls.other_employee = User.objects.create_user(
            username="employee2",
            email="employee2@example.com",
            full_name="Employee Two",
            role="employee",
            password="TestPass123!"
        )
        cls.staff = User.objects.create_user(
            username="staff1",
            email="staff1@example.com",
            full_name="Staff One",
            role="staff",
            password="TestPass123!"
        )
        cls.equipment = Equipment.objects.create(
            asset_tag="LAP-TEST-001",
            name="Test Laptop",
            category="laptop",
            status="available"
        )

    def create_request(self, employee=None, equipment=None, status_value="pending"):
        return LoanRequest.objects.create(
            employee=employee or self.employee,
            equipment=equipment or self.equipment,
            status=status_value
        )

    def test_employee_can_create_request_without_note(self):
        self.client.force_authenticate(user=self.employee)

        response = self.client.post(
            "/api/loans/requests/create/",
            {"equipment": self.equipment.id},
            format="json"
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["request"]["note"], "")

    def test_staff_can_cancel_reservation_before_pickup(self):
        loan_request = self.create_request(status_value="approved")
        self.equipment.status = "reserved"
        self.equipment.save(update_fields=["status"])
        self.client.force_authenticate(user=self.staff)

        response = self.client.post(
            f"/api/loans/{loan_request.id}/cancel/",
            {"cancellation_reason": "Never collected"},
            format="json"
        )

        self.assertEqual(response.status_code, 200)
        loan_request.refresh_from_db()
        self.equipment.refresh_from_db()
        self.assertEqual(loan_request.status, "cancelled")
        self.assertEqual(loan_request.cancellation_reason, "Never collected")
        self.assertEqual(loan_request.processed_by, self.staff)
        self.assertEqual(self.equipment.status, "available")
        self.assertTrue(
            RequestHistory.objects.filter(
                loan_request=loan_request,
                action="cancelled",
                performed_by=self.staff
            ).exists()
        )

    def test_staff_cancellation_requires_reason(self):
        loan_request = self.create_request(status_value="approved")
        self.equipment.status = "reserved"
        self.equipment.save(update_fields=["status"])
        self.client.force_authenticate(user=self.staff)

        response = self.client.post(
            f"/api/loans/{loan_request.id}/cancel/", {}, format="json"
        )

        self.assertEqual(response.status_code, 400)
        loan_request.refresh_from_db()
        self.equipment.refresh_from_db()
        self.assertEqual(loan_request.status, "approved")
        self.assertEqual(self.equipment.status, "reserved")

    def test_staff_cancelling_pending_request_keeps_availability(self):
        loan_request = self.create_request()
        self.client.force_authenticate(user=self.staff)

        response = self.client.post(
            f"/api/loans/{loan_request.id}/cancel/",
            {"cancellation_reason": "Duplicate"},
            format="json"
        )

        self.assertEqual(response.status_code, 200)
        self.equipment.refresh_from_db()
        self.assertEqual(self.equipment.status, "available")

    def test_checked_out_or_closed_requests_cannot_be_cancelled(self):
        self.client.force_authenticate(user=self.staff)

        for status_value in ["checked_out", "returned", "rejected"]:
            with self.subTest(status=status_value):
                loan_request = self.create_request(status_value=status_value)

                response = self.client.post(
                    f"/api/loans/{loan_request.id}/cancel/",
                    {"cancellation_reason": "Too late"},
                    format="json"
                )

                self.assertEqual(response.status_code, 400)
                loan_request.refresh_from_db()
                self.assertEqual(loan_request.status, status_value)

    def test_request_for_unavailable_item_explains_why(self):
        self.equipment.status = "reserved"
        self.equipment.save(update_fields=["status"])
        self.client.force_authenticate(user=self.employee)

        response = self.client.post(
            "/api/loans/requests/create/",
            {"equipment": self.equipment.id},
            format="json"
        )

        self.assertEqual(response.status_code, 409)
        self.assertIn("Reserved", response.data["error"])
        self.assertEqual(LoanRequest.objects.count(), 0)

    def test_one_open_request_per_employee_and_item(self):
        self.client.force_authenticate(user=self.employee)
        url = "/api/loans/requests/create/"
        body = {"equipment": self.equipment.id}

        self.assertEqual(self.client.post(url, body, format="json").status_code, 201)
        self.assertEqual(self.client.post(url, body, format="json").status_code, 400)

        self.client.force_authenticate(user=self.other_employee)
        self.assertEqual(self.client.post(url, body, format="json").status_code, 201)

    def test_reserved_item_cannot_be_returned_before_pickup(self):
        loan_request = self.create_request(status_value="approved")
        self.equipment.status = "reserved"
        self.equipment.save(update_fields=["status"])
        self.client.force_authenticate(user=self.staff)

        response = self.client.post(
            f"/api/loans/{loan_request.id}/return/", {}, format="json"
        )

        self.assertEqual(response.status_code, 400)
        loan_request.refresh_from_db()
        self.assertEqual(loan_request.status, "approved")

    def test_history_access(self):
        loan_request = self.create_request()
        RequestHistory.objects.create(
            loan_request=loan_request,
            action="requested",
            performed_by=self.employee
        )
        request_url = f"/api/loans/{loan_request.id}/history/"
        item_url = f"/api/loans/equipment/{self.equipment.id}/history/"

        for user, request_status, item_status in [
            (self.employee, 200, 403),
            (self.other_employee, 404, 403),
            (self.staff, 200, 200),
        ]:
            with self.subTest(user=user.email):
                self.client.force_authenticate(user=user)
                self.assertEqual(self.client.get(request_url).status_code, request_status)
                self.assertEqual(self.client.get(item_url).status_code, item_status)

    def test_employee_can_cancel_own_approved_reservation(self):
        loan_request = self.create_request(status_value="approved")
        self.equipment.status = "reserved"
        self.equipment.save(update_fields=["status"])
        self.client.force_authenticate(user=self.employee)

        response = self.client.post(
            f"/api/loans/{loan_request.id}/cancel/",
            {"cancellation_reason": "No longer needed"},
            format="json"
        )

        self.assertEqual(response.status_code, 200)
        loan_request.refresh_from_db()
        self.equipment.refresh_from_db()
        self.assertEqual(loan_request.status, "cancelled")
        self.assertEqual(self.equipment.status, "available")
        self.assertTrue(
            RequestHistory.objects.filter(
                loan_request=loan_request,
                action="cancelled",
                performed_by=self.employee
            ).exists()
        )

    def test_employee_cannot_cancel_another_employees_request(self):
        loan_request = self.create_request(employee=self.other_employee)
        self.client.force_authenticate(user=self.employee)

        response = self.client.post(
            f"/api/loans/{loan_request.id}/cancel/",
            {},
            format="json"
        )

        self.assertEqual(response.status_code, 404)
        loan_request.refresh_from_db()
        self.assertEqual(loan_request.status, "pending")

    def test_two_requests_for_same_item_cannot_both_be_approved(self):
        first = self.create_request(employee=self.employee)
        second = self.create_request(employee=self.other_employee)
        self.client.force_authenticate(user=self.staff)

        first_response = self.client.post(
            f"/api/loans/{first.id}/approve/",
            {},
            format="json"
        )
        second_response = self.client.post(
            f"/api/loans/{second.id}/approve/",
            {},
            format="json"
        )

        self.assertEqual(first_response.status_code, 200)
        self.assertEqual(second_response.status_code, 409)

        first.refresh_from_db()
        second.refresh_from_db()
        self.equipment.refresh_from_db()
        self.assertEqual(first.status, "approved")
        self.assertEqual(second.status, "pending")
        self.assertEqual(self.equipment.status, "reserved")

    def test_return_note_is_optional(self):
        loan_request = self.create_request(status_value="checked_out")
        self.equipment.status = "checked_out"
        self.equipment.save(update_fields=["status"])
        self.client.force_authenticate(user=self.staff)

        response = self.client.post(
            f"/api/loans/{loan_request.id}/return/",
            {"damaged": False},
            format="json"
        )

        self.assertEqual(response.status_code, 200)
        loan_request.refresh_from_db()
        self.equipment.refresh_from_db()
        self.assertEqual(loan_request.status, "returned")
        self.assertEqual(loan_request.return_condition_note, "")
        self.assertEqual(self.equipment.status, "available")

    def test_staff_can_view_request_history(self):
        loan_request = self.create_request()
        RequestHistory.objects.create(
            loan_request=loan_request,
            action="requested",
            performed_by=self.employee,
            details="Loan request submitted"
        )
        self.client.force_authenticate(user=self.staff)

        response = self.client.get(
            f"/api/loans/{loan_request.id}/history/"
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data[0]["performed_by_name"], "Employee One")
