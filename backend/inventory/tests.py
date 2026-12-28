from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import User
from loans.models import LoanRequest
from .models import Equipment


class EquipmentCatalogAndRetirementTests(TestCase):
    client_class = APIClient

    @classmethod
    def setUpTestData(cls):
        cls.employee = User.objects.create_user(
            username="employee",
            email="employee@example.com",
            full_name="Employee",
            role="employee",
            password="TestPass123!"
        )
        cls.staff = User.objects.create_user(
            username="staff",
            email="staff@example.com",
            full_name="Staff",
            role="staff",
            password="TestPass123!"
        )
        cls.pending_equipment = Equipment.objects.create(
            asset_tag="LAP-PENDING",
            name="Pending Laptop",
            category="laptop",
            status="available"
        )
        cls.reserved_equipment = Equipment.objects.create(
            asset_tag="MON-RESERVED",
            name="Reserved Monitor",
            category="monitor",
            status="reserved"
        )
        cls.retired_equipment = Equipment.objects.create(
            asset_tag="OLD-RETIRED",
            name="Retired Device",
            category="other",
            status="retired"
        )

    def test_employee_catalog_includes_unavailable_items_but_hides_retired(self):
        self.client.force_authenticate(user=self.employee)

        response = self.client.get("/api/inventory/")

        self.assertEqual(response.status_code, 200)
        asset_tags = {item["asset_tag"] for item in response.data}
        self.assertIn("LAP-PENDING", asset_tags)
        self.assertIn("MON-RESERVED", asset_tags)
        self.assertNotIn("OLD-RETIRED", asset_tags)

    def test_employee_catalog_supports_category_and_availability_filters(self):
        self.client.force_authenticate(user=self.employee)

        category_response = self.client.get(
            "/api/inventory/?category=monitor"
        )
        availability_response = self.client.get(
            "/api/inventory/?availability=reserved"
        )

        self.assertEqual(category_response.status_code, 200)
        self.assertEqual(availability_response.status_code, 200)
        self.assertEqual(
            {item["asset_tag"] for item in category_response.data},
            {"MON-RESERVED"}
        )
        self.assertEqual(
            {item["asset_tag"] for item in availability_response.data},
            {"MON-RESERVED"}
        )

    def test_staff_cannot_retire_equipment_with_pending_request(self):
        LoanRequest.objects.create(
            employee=self.employee,
            equipment=self.pending_equipment,
            status="pending"
        )
        self.client.force_authenticate(user=self.staff)

        response = self.client.delete(
            f"/api/inventory/{self.pending_equipment.id}/retire/"
        )

        self.assertEqual(response.status_code, 400)
        self.pending_equipment.refresh_from_db()
        self.assertNotEqual(self.pending_equipment.status, "retired")

    def test_update_endpoint_cannot_change_status(self):
        LoanRequest.objects.create(
            employee=self.employee,
            equipment=self.pending_equipment,
            status="pending"
        )
        self.client.force_authenticate(user=self.staff)

        response = self.client.put(
            f"/api/inventory/{self.pending_equipment.id}/update/",
            {
                "asset_tag": "LAP-PENDING",
                "name": "Renamed Laptop",
                "category": "laptop",
                "status": "retired",
            },
            format="json"
        )

        self.assertEqual(response.status_code, 200)
        self.pending_equipment.refresh_from_db()
        self.assertEqual(self.pending_equipment.name, "Renamed Laptop")
        self.assertEqual(self.pending_equipment.status, "available")
