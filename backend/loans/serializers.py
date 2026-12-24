from rest_framework import serializers
from .models import LoanRequest, RequestHistory


class LoanRequestSerializer(serializers.ModelSerializer):

    class Meta:
        model = LoanRequest

        fields = [
            'id',
            'employee',
            'equipment',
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

    class Meta:
        model = RequestHistory

        fields = [
            'id',
            'loan_request',
            'action',
            'performed_by',
            'details',
            'created_at',
        ]