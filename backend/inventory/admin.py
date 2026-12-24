
from django.contrib import admin
from .models import Equipment


@admin.register(Equipment)
class EquipmentAdmin(admin.ModelAdmin):

    list_display = ('asset_tag', 'name', 'category', 'status')

    list_filter = ('category', 'status')

    search_fields = ('name', 'asset_tag')
