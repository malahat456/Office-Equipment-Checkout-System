
from django.db import models


class Equipment(models.Model):

    CATEGORY_CHOICES = [
        ('laptop', 'Laptop'),
        ('monitor', 'Monitor'),
        ('projector', 'Projector'),
        ('other', 'Other'),
    ]

    STATUS_CHOICES = [
        ('available', 'Available'),
        ('reserved', 'Reserved'),
        ('checked_out', 'Checked out'),
        ('maintenance', 'Under maintenance'),
        ('retired', 'Retired'),
    ]

    asset_tag = models.CharField(max_length=50, unique=True)

    name = models.CharField(max_length=100)

    category = models.CharField(
        max_length=20,
        choices=CATEGORY_CHOICES
    )

    description = models.TextField(blank=True)

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='available'
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.name} ({self.asset_tag})"
