from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
from django.db import models, transaction
from .models import Equipment
from .serializers import EquipmentSerializer
from .permissions import IsStaffUser


class EquipmentListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.role == 'staff':
            equipment = Equipment.objects.all()
        else:
            # Employees can see current availability, including unavailable states,
            # but retired assets remain hidden from the employee catalog.
            equipment = Equipment.objects.exclude(status='retired')

        search_query = request.query_params.get('search', '').strip()
        if search_query:
            equipment = equipment.filter(
                models.Q(name__icontains=search_query) |
                models.Q(asset_tag__icontains=search_query)
            )

        category = request.query_params.get('category', '').strip()
        if category and category != 'all':
            equipment = equipment.filter(category=category)

        availability = request.query_params.get('availability', '').strip()
        if availability and availability != 'all':
            equipment = equipment.filter(status=availability)

        serializer = EquipmentSerializer(equipment.order_by('name'), many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

class EquipmentDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, equipment_id):
        try:
            if request.user.role == 'staff':
                equipment = Equipment.objects.get(id=equipment_id)
            else:
                equipment = Equipment.objects.get(
                    id=equipment_id
                )
                if equipment.status == 'retired':
                    raise Equipment.DoesNotExist
        except Equipment.DoesNotExist:
            return Response(
                {"error": "Equipment not found"},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = EquipmentSerializer(equipment)

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )

class EquipmentCreateView(APIView):
    permission_classes = [IsStaffUser]

    def post(self, request):
        serializer = EquipmentSerializer(data=request.data)

        if serializer.is_valid():
            serializer.save()

            return Response(
                {
                    "message": "Equipment added successfully",
                    "equipment": serializer.data
                },
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )

class EquipmentUpdateView(APIView):
    permission_classes = [IsStaffUser]

    @transaction.atomic
    def put(self, request, equipment_id):
        try:
            equipment = Equipment.objects.select_for_update().get(
                id=equipment_id
            )
        except Equipment.DoesNotExist:
            return Response(
                {"error": "Equipment not found"},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = EquipmentSerializer(
            equipment,
            data=request.data
        )

        if serializer.is_valid():
            serializer.save()

            return Response({
                "message": "Equipment updated successfully",
                "equipment": serializer.data
            }, status=status.HTTP_200_OK)

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )

class EquipmentRetireView(APIView):
    permission_classes = [IsStaffUser]

    @transaction.atomic
    def delete(self, request, equipment_id):
        try:
            equipment = Equipment.objects.select_for_update().get(
                id=equipment_id
            )
        except Equipment.DoesNotExist:
            return Response(
                {"error": "Equipment not found"},
                status=status.HTTP_404_NOT_FOUND
            )

        from loans.models import LoanRequest

        if LoanRequest.objects.filter(
            equipment=equipment,
            status__in=['pending', 'approved', 'checked_out']
        ).exists():
            return Response(
                {"error": "Equipment cannot be retired while it has pending requests, a reservation, or an active loan."},
                status=status.HTTP_400_BAD_REQUEST
            )

        equipment.status = 'retired'
        equipment.save()

        return Response(
            {"message": "Equipment retired successfully"},
            status=status.HTTP_200_OK
        )

class EquipmentMaintenanceView(APIView):
    permission_classes = [IsStaffUser]

    @transaction.atomic
    def post(self, request, equipment_id):
        try:
            equipment = Equipment.objects.select_for_update().get(
                id=equipment_id
            )
        except Equipment.DoesNotExist:
            return Response(
                {"error": "Equipment not found"},
                status=status.HTTP_404_NOT_FOUND
            )

        if equipment.status != 'available':
            return Response(
                {
                    "error": (
                        "Only available equipment can be moved to "
                        "maintenance. This item is "
                        f"{equipment.get_status_display().lower()}."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        equipment.status = 'maintenance'
        equipment.save()

        return Response(
            {"message": "Equipment moved to maintenance successfully"},
            status=status.HTTP_200_OK
        )

class EquipmentAvailableView(APIView):
    permission_classes = [IsStaffUser]

    @transaction.atomic
    def post(self, request, equipment_id):
        try:
            equipment = Equipment.objects.select_for_update().get(
                id=equipment_id
            )
        except Equipment.DoesNotExist:
            return Response(
                {"error": "Equipment not found"},
                status=status.HTTP_404_NOT_FOUND
            )

        if equipment.status != 'maintenance':
            return Response(
                {"error": "Only equipment in maintenance can be marked available"},
                status=status.HTTP_400_BAD_REQUEST
            )

        equipment.status = 'available'
        equipment.save()

        return Response(
            {"message": "Equipment marked as available successfully"},
            status=status.HTTP_200_OK
        )