from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
from django.db import models
from .models import Equipment
from .serializers import EquipmentSerializer
from .permissions import IsStaffUser


class EquipmentListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.role == 'staff':
           equipment = Equipment.objects.all()
        else:
           equipment = Equipment.objects.filter(status='available')

        search_query = request.query_params.get('search')

        if search_query:
            equipment = equipment.filter(
                models.Q(name__icontains=search_query) |
                models.Q(asset_tag__icontains=search_query)
            )
        
        category = request.query_params.get('category')

        if category:
            equipment = equipment.filter(category=category)

        serializer = EquipmentSerializer(equipment, many=True)

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )

class EquipmentDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, equipment_id):
        try:
            equipment = Equipment.objects.get(
                id=equipment_id,
                status='available'
            )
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

    def put(self, request, equipment_id):
        try:
            equipment = Equipment.objects.get(id=equipment_id)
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

    def delete(self, request, equipment_id):
        try:
            equipment = Equipment.objects.get(id=equipment_id)
        except Equipment.DoesNotExist:
            return Response(
                {"error": "Equipment not found"},
                status=status.HTTP_404_NOT_FOUND
            )

        if equipment.status in ['reserved', 'checked_out']:
            return Response(
                {"error": "Equipment cannot be retired while reserved or checked out"},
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

    def post(self, request, equipment_id):
        try:
            equipment = Equipment.objects.get(id=equipment_id)
        except Equipment.DoesNotExist:
            return Response(
                {"error": "Equipment not found"},
                status=status.HTTP_404_NOT_FOUND
            )

        if equipment.status in ['reserved', 'checked_out', 'retired']:
            return Response(
                {"error": "Equipment cannot be moved to maintenance"},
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

    def post(self, request, equipment_id):
        try:
            equipment = Equipment.objects.get(id=equipment_id)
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