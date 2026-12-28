from datetime import timedelta

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from accounts.models import User
from inventory.models import Equipment
from loans.models import LoanRequest, RequestHistory

PASSWORD = "Demo-Pass-2026"

ACCOUNTS = [
    ("sara.employee@example.com", "Sara Employee", "employee"),
    ("bilal.employee@example.com", "Bilal Employee", "employee"),
    ("staff@example.com", "Demo Staff", "staff"),
]

EQUIPMENT = [
    ("DEMO-LAP-001", "Dell Latitude 5440", "laptop", "14-inch laptop, 16 GB RAM"),
    ("DEMO-LAP-002", "Dell Latitude 5440", "laptop", "14-inch laptop, 16 GB RAM"),
    ("DEMO-LAP-003", "MacBook Air 13", "laptop", "13-inch laptop with charger"),
    ("DEMO-MON-001", "LG UltraFine 27", "monitor", "27-inch 4K monitor"),
    ("DEMO-PRO-001", "Epson EB-X51", "projector", "Meeting room projector"),
    ("DEMO-OTH-001", "Logitech Rally Camera", "other", "Conference camera"),
]


class Command(BaseCommand):
    help = "Create demo accounts, equipment and one overdue loan for local use."

    @transaction.atomic
    def handle(self, *args, **options):
        if not settings.DEBUG:
            raise CommandError("seed_demo only runs when DEBUG is on.")

        users = {}
        for email, full_name, role in ACCOUNTS:
            user, _ = User.objects.get_or_create(
                email=email,
                defaults={
                    "username": email,
                    "full_name": full_name,
                    "role": role,
                },
            )
            user.set_password(PASSWORD)
            user.save()
            users[email] = user

        for asset_tag, name, category, description in EQUIPMENT:
            item, created = Equipment.objects.get_or_create(
                asset_tag=asset_tag,
                defaults={
                    "name": name,
                    "category": category,
                    "description": description,
                },
            )
            if created and asset_tag == "DEMO-PRO-001":
                self.create_overdue_loan(
                    item,
                    users["bilal.employee@example.com"],
                    users["staff@example.com"],
                )

        self.stdout.write(self.style.SUCCESS("Demo data is ready."))
        for email, _, role in ACCOUNTS:
            self.stdout.write(f"  {role}: {email} / {PASSWORD}")

    def create_overdue_loan(self, item, employee, staff):
        now = timezone.now()
        requested, approved, picked_up, due = (
            now - timedelta(days=days) for days in (10, 9, 8, 1)
        )

        loan = LoanRequest.objects.create(
            employee=employee,
            equipment=item,
            note="Client presentation",
            status="checked_out",
            approved_at=approved,
            picked_up_at=picked_up,
            due_at=due,
            processed_by=staff,
        )
        LoanRequest.objects.filter(pk=loan.pk).update(requested_at=requested)
        item.status = "checked_out"
        item.save(update_fields=["status"])

        for action, user, when, details in [
            ("requested", employee, requested, "Loan request submitted"),
            ("approved", staff, approved, "Loan request approved"),
            ("picked_up", staff, picked_up, f"Equipment picked up. Due date: {due}"),
        ]:
            entry = RequestHistory.objects.create(
                loan_request=loan,
                action=action,
                performed_by=user,
                details=details,
            )
            # created_at is set automatically, so backdate it afterwards.
            RequestHistory.objects.filter(pk=entry.pk).update(created_at=when)
