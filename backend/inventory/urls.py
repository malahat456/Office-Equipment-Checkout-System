from django.urls import path
from .views import (
    EquipmentListView,
    EquipmentDetailView,
    EquipmentCreateView,
    EquipmentUpdateView,
    EquipmentRetireView,
    EquipmentMaintenanceView,
    EquipmentAvailableView,
)

urlpatterns = [
    path('', EquipmentListView.as_view(), name='equipment-list'),
    path('create/', EquipmentCreateView.as_view(), name='equipment-create'),
    path('<int:equipment_id>/', EquipmentDetailView.as_view(), name='equipment-detail'),
    path('<int:equipment_id>/update/', EquipmentUpdateView.as_view(), name='equipment-update'),
    path('<int:equipment_id>/retire/', EquipmentRetireView.as_view(), name='equipment-retire'),
    path('<int:equipment_id>/maintenance/', EquipmentMaintenanceView.as_view(), name='equipment-maintenance'),
    path('<int:equipment_id>/available/', EquipmentAvailableView.as_view(), name='equipment-available'),
]