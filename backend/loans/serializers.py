from rest_framework import serializers
from .models import LoanRequest, RequestHistory


class LoanRequestSerializer(serializers.ModelSerializer):
    employee_name = serializers.CharField(source='employee.full_name', read_only=True)
    employee_email = serializers.EmailField(source='employee.email', read_only=True)
    asset_tag = serializers.CharField(source='equipment.asset_tag', read_only=True)
    equipment_name = serializers.CharField(source='equipment.name', read_only=True)
    equipment_status = serializers.CharField(source='equipment.status', read_only=True)
    processed_by_name = serializers.CharField(source='processed_by.full_name', read_only=True, allow_null=True)

    class Meta:
        model = LoanRequest

        fields = [
            'id',
            'employee',
            'employee_name',
            'employee_email',
            'equipment',
            'equipment_name',
            'asset_tag',
            'equipment_status',
            'note',
            'status',
            'requested_at',
            'approved_at',
            'picked_up_at',
            'due_at',
            'returned_at',
            'return_condition_note',
            'rejection_reason',
            'cancellation_reason',
            'processed_by',
            'processed_by_name',
        ]

        read_only_fields = [
            'id',
            'employee',
            'status',
            'requested_at',
            'approved_at',
            'picked_up_at',
            'due_at',
            'returned_at',
            'return_condition_note',
            'rejection_reason',
            'cancellation_reason',
            'processed_by',
        ]

class RequestHistorySerializer(serializers.ModelSerializer):
    performed_by_name = serializers.CharField(source='performed_by.full_name', read_only=True, allow_null=True)
    employee_name = serializers.CharField(source='loan_request.employee.full_name', read_only=True)

    class Meta:
        model = RequestHistory

        fields = [
            'id',
            'loan_request',
            'action',
            'performed_by',
            'performed_by_name',
            'employee_name',
            'details',
            'created_at',
        ]