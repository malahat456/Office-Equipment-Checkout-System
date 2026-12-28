from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status

from inventory.models import Equipment
from .models import LoanRequest, RequestHistory
from .serializers import LoanRequestSerializer, RequestHistorySerializer
from .permissions import IsEmployeeUser
from inventory.permissions import IsStaffUser
from django.utils import timezone
from django.db import transaction, OperationalError
from rest_framework import serializers


class LoanRequestCreateView(APIView):
    permission_classes = [IsEmployeeUser]

    @transaction.atomic
    def post(self, request):
        equipment_id = request.data.get('equipment')

        try:
            equipment = Equipment.objects.select_for_update().get(
                id=equipment_id
            )
        except (Equipment.DoesNotExist, ValueError, TypeError):
            return Response(
                {"error": "Equipment not found"},
                status=status.HTTP_404_NOT_FOUND
            )

        existing_request = LoanRequest.objects.filter(
            employee=request.user,
            equipment=equipment,
            status__in=['pending', 'approved', 'checked_out']
        ).exists()

        if existing_request:
            return Response(
                {"error": "You already have an active request for this equipment"},
                status=status.HTTP_400_BAD_REQUEST
            )

        if equipment.status != 'available':
            return Response(
                {
                    "error": (
                        "Your request could not be completed because this "
                        "item is no longer available. Its current status is: "
                        f"{equipment.get_status_display()}."
                    )
                },
                status=status.HTTP_409_CONFLICT
            )

        serializer = LoanRequestSerializer(data=request.data)

        if serializer.is_valid():
            loan_request = serializer.save(
                employee=request.user,
                equipment=equipment
            )

            RequestHistory.objects.create(
                loan_request=loan_request,
                action='requested',
                performed_by=request.user,
                details='Loan request submitted'
            )

            return Response(
                {
                    "message": "Loan request submitted successfully",
                    "request": serializer.data
                },
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )

class MyLoanRequestsView(APIView):
    permission_classes = [IsEmployeeUser]

    def get(self, request):
        loan_requests = LoanRequest.objects.filter(
            employee=request.user
        ).order_by('-requested_at')

        serializer = LoanRequestSerializer(
            loan_requests,
            many=True
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )

class AllLoanRequestsView(APIView):
    permission_classes = [IsStaffUser]

    def get(self, request):
        loan_requests = LoanRequest.objects.all().order_by('-requested_at')

        serializer = LoanRequestSerializer(
            loan_requests,
            many=True
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )


class ApproveLoanRequestView(APIView):
    permission_classes = [IsStaffUser]

    def post(self, request, request_id):
        # Read the request before opening the transaction. The first database
        # operation inside the transaction is a conditional equipment UPDATE.
        # This serializes competing writers on SQLite as well as databases
        # that support row-level locks.
        try:
            loan_request = LoanRequest.objects.get(id=request_id)
        except LoanRequest.DoesNotExist:
            return Response(
                {"error": "Loan request not found."},
                status=status.HTTP_404_NOT_FOUND
            )
        except OperationalError:
            return Response(
                {
                    "error": (
                        "The request is being updated by another staff member. "
                        "Refresh the requests and try again."
                    )
                },
                status=status.HTTP_409_CONFLICT
            )

        if loan_request.status != 'pending':
            return Response(
                {
                    "error": (
                        "This request has already been processed. "
                        "Only pending requests can be approved."
                    )
                },
                status=status.HTTP_409_CONFLICT
            )

        approved_at = timezone.now()

        try:
            with transaction.atomic():
                # Only one competing request can change this item from
                # available to reserved. The conditional UPDATE is the
                # concurrency guard; do not replace it with get()/save().
                reserved = Equipment.objects.filter(
                    id=loan_request.equipment_id,
                    status='available'
                ).update(status='reserved')

                if reserved == 0:
                    return Response(
                        {
                            "error": (
                                "This item has already been reserved "
                                "or is no longer available. "
                                "The request remains pending."
                            )
                        },
                        status=status.HTTP_409_CONFLICT
                    )

                # Also condition the request update on pending status. If
                # another action processed it after our initial read, roll
                # back the equipment reservation.
                updated_request = LoanRequest.objects.filter(
                    id=request_id,
                    status='pending'
                ).update(
                    status='approved',
                    approved_at=approved_at,
                    processed_by=request.user
                )

                if updated_request == 0:
                    transaction.set_rollback(True)
                    return Response(
                        {
                            "error": (
                                "This request has already been processed. "
                                "Refresh the requests and try again."
                            )
                        },
                        status=status.HTTP_409_CONFLICT
                    )

                RequestHistory.objects.create(
                    loan_request_id=request_id,
                    action='approved',
                    performed_by=request.user,
                    details='Loan request approved'
                )

        except OperationalError:
            return Response(
                {
                    "error": (
                        "This item is currently being reserved "
                        "by another staff member. "
                        "The request remains pending. Refresh the requests."
                    )
                },
                status=status.HTTP_409_CONFLICT
            )

        return Response(
            {
                "message": "Loan request approved successfully",
                "request_id": request_id,
                "status": "approved",
                "equipment_status": "reserved"
            },
            status=status.HTTP_200_OK
        )

class RejectLoanRequestView(APIView):
    permission_classes = [IsStaffUser]

    @transaction.atomic
    def post(self, request, request_id):

        try:
            loan_request = LoanRequest.objects.select_for_update().get(
                id=request_id
            )
        except LoanRequest.DoesNotExist:
            return Response(
                {"error": "Loan request not found"},
                status=status.HTTP_404_NOT_FOUND
            )

        if loan_request.status != 'pending':
            return Response(
                {"error": "Only pending requests can be rejected"},
                status=status.HTTP_400_BAD_REQUEST
            )

        reason = request.data.get('rejection_reason', '').strip()

        if not reason:
            return Response(
                {"error": "Rejection reason is required"},
                status=status.HTTP_400_BAD_REQUEST
            )

        loan_request.status = 'rejected'
        loan_request.rejection_reason = reason
        loan_request.processed_by = request.user
        loan_request.save()

        RequestHistory.objects.create(
            loan_request=loan_request,
            action='rejected',
            performed_by=request.user,
            details=reason
        )

        return Response(
            {
                "message": "Loan request rejected successfully",
                "request_id": loan_request.id,
                "status": loan_request.status,
                "rejection_reason": loan_request.rejection_reason
            },
            status=status.HTTP_200_OK
        )

class CancelLoanRequestView(APIView):
    # Employees can cancel their own requests before pickup. Staff can cancel
    # any request before pickup, with a reason the employee can see.
    permission_classes = [IsEmployeeUser | IsStaffUser]

    def post(self, request, request_id):
        is_staff = request.user.role == 'staff'
        reason = str(request.data.get('cancellation_reason') or '').strip()

        if is_staff and not reason:
            return Response(
                {"error": "Cancellation reason is required"},
                status=status.HTTP_400_BAD_REQUEST
            )

        loan_requests = LoanRequest.objects.all()
        if not is_staff:
            loan_requests = loan_requests.filter(employee=request.user)

        with transaction.atomic():

            try:
                loan_request = loan_requests.select_for_update().get(
                    id=request_id
                )
            except LoanRequest.DoesNotExist:
                return Response(
                    {"error": "Loan request not found"},
                    status=status.HTTP_404_NOT_FOUND
                )

            if loan_request.status not in ['pending', 'approved']:
                return Response(
                    {
                        "error": "Only pending or approved requests can be cancelled"
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            if loan_request.status == 'approved':

                equipment = Equipment.objects.select_for_update().get(
                    id=loan_request.equipment_id
                )

                if equipment.status != 'reserved':
                    return Response(
                        {"error": "Equipment is not in reserved status"},
                        status=status.HTTP_400_BAD_REQUEST
                    )

                equipment.status = 'available'
                equipment.save(update_fields=['status'])

            loan_request.status = 'cancelled'
            loan_request.cancellation_reason = reason
            if is_staff:
                loan_request.processed_by = request.user
            loan_request.save(
                update_fields=[
                    'status',
                    'cancellation_reason',
                    'processed_by'
                ]
            )

            RequestHistory.objects.create(
                loan_request=loan_request,
                action='cancelled',
                performed_by=request.user,
                details=reason or 'Loan request cancelled by employee'
            )

        return Response(
            {
                "message": "Loan request cancelled successfully",
                "request_id": loan_request.id,
                "status": loan_request.status,
                "cancellation_reason": loan_request.cancellation_reason
            },
            status=status.HTTP_200_OK
        )

class PickupLoanView(APIView):
    permission_classes = [IsStaffUser]

    def post(self, request, request_id):

        try:
            due_at = serializers.DateTimeField().run_validation(
                request.data.get('due_at')
            )
        except serializers.ValidationError as error:
            return Response(
                {"error": error.detail},
                status=status.HTTP_400_BAD_REQUEST
            )

        if due_at <= timezone.now():
            return Response(
                {"error": "Due date must be in the future"},
                status=status.HTTP_400_BAD_REQUEST
            )

        with transaction.atomic():

            try:
                loan_request = LoanRequest.objects.select_for_update().get(
                    id=request_id
                )
            except LoanRequest.DoesNotExist:
                return Response(
                    {"error": "Loan request not found"},
                    status=status.HTTP_404_NOT_FOUND
                )

            if loan_request.status != 'approved':
                return Response(
                    {"error": "Only approved requests can be picked up"},
                    status=status.HTTP_400_BAD_REQUEST
                )

            equipment = Equipment.objects.select_for_update().get(
                id=loan_request.equipment_id
            )

            if equipment.status != 'reserved':
                return Response(
                    {"error": "Equipment is not reserved"},
                    status=status.HTTP_400_BAD_REQUEST
                )

            loan_request.status = 'checked_out'
            loan_request.picked_up_at = timezone.now()
            loan_request.due_at = due_at
            loan_request.save(
                update_fields=[
                    'status',
                    'picked_up_at',
                    'due_at'
                ]
            )

            equipment.status = 'checked_out'
            equipment.save(update_fields=['status'])

            RequestHistory.objects.create(
                loan_request=loan_request,
                action='picked_up',
                performed_by=request.user,
                details=f'Equipment picked up. Due date: {due_at}'
            )

        return Response(
            {
                "message": "Equipment picked up successfully",
                "request_id": loan_request.id,
                "status": loan_request.status,
                "picked_up_at": loan_request.picked_up_at,
                "due_at": loan_request.due_at,
                "equipment_status": equipment.status
            },
            status=status.HTTP_200_OK
        )

class ReturnLoanView(APIView):
    permission_classes = [IsStaffUser]

    @transaction.atomic
    def post(self, request, request_id):

        try:
            loan_request = LoanRequest.objects.select_for_update().get(
                id=request_id
            )
        except LoanRequest.DoesNotExist:
            return Response(
                {"error": "Loan request not found"},
                status=status.HTTP_404_NOT_FOUND
            )

        if loan_request.status != 'checked_out':
            return Response(
                {"error": "Only checked-out equipment can be returned"},
                status=status.HTTP_400_BAD_REQUEST
            )

        condition_note = request.data.get(
            'return_condition_note', ''
        ).strip()

        damaged = request.data.get('damaged', False)

        if not isinstance(damaged, bool):
            return Response(
                {"error": "Damaged must be true or false"},
                status=status.HTTP_400_BAD_REQUEST
            )

        loan_request.status = 'returned'
        loan_request.returned_at = timezone.now()
        loan_request.return_condition_note = condition_note
        loan_request.processed_by = request.user

        loan_request.save()

        equipment = Equipment.objects.select_for_update().get(
            id=loan_request.equipment_id
        )

        if damaged:
            equipment.status = 'maintenance'
        else:
            equipment.status = 'available'

        equipment.save()

        RequestHistory.objects.create(
            loan_request=loan_request,
            action='returned',
            performed_by=request.user,
            details=condition_note or 'Equipment returned; no condition note provided.'
        )

        return Response(
            {
                "message": "Equipment returned successfully",
                "request_id": loan_request.id,
                "status": loan_request.status,
                "return_condition_note": loan_request.return_condition_note,
                "equipment_status": equipment.status
            },
            status=status.HTTP_200_OK
        )

class MyLoansView(APIView):
    permission_classes = [IsEmployeeUser]

    def get(self, request):

        my_loans = LoanRequest.objects.filter(
            employee=request.user,
            status__in=[
                'approved',
                'checked_out',
                'returned'
            ]
        ).order_by('-requested_at')

        serializer = LoanRequestSerializer(
            my_loans,
            many=True
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )

class AllLoansView(APIView):
    permission_classes = [IsStaffUser]

    def get(self, request):

        all_loans = LoanRequest.objects.filter(
            status__in=[
                'approved',
                'checked_out',
                'returned'
            ]
        ).order_by('-requested_at')

        serializer = LoanRequestSerializer(
            all_loans,
            many=True
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )

class OverdueLoansView(APIView):
    permission_classes = [IsStaffUser]

    def get(self, request):

        overdue_loans = LoanRequest.objects.filter(
            status='checked_out',
            due_at__lt=timezone.now()
        ).order_by('due_at')

        serializer = LoanRequestSerializer(
            overdue_loans,
            many=True
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )

class EquipmentHistoryView(APIView):
    permission_classes = [IsStaffUser]

    def get(self, request, equipment_id):

        if not Equipment.objects.filter(id=equipment_id).exists():
            return Response(
                {"error": "Equipment not found"},
                status=status.HTTP_404_NOT_FOUND
            )

        history = RequestHistory.objects.filter(
            loan_request__equipment_id=equipment_id
        ).select_related(
            'performed_by', 'loan_request__employee'
        ).order_by('-created_at', '-id')

        return Response(
            RequestHistorySerializer(history, many=True).data,
            status=status.HTTP_200_OK
        )

class RequestHistoryView(APIView):
    # Staff can see any request's history; employees only their own.
    permission_classes = [IsEmployeeUser | IsStaffUser]

    def get(self, request, request_id):

        loan_requests = LoanRequest.objects.all()
        if request.user.role != 'staff':
            loan_requests = loan_requests.filter(employee=request.user)

        try:
            loan_request = loan_requests.get(
                id=request_id
            )
        except LoanRequest.DoesNotExist:
            return Response(
                {"error": "Loan request not found"},
                status=status.HTTP_404_NOT_FOUND
            )

        history = RequestHistory.objects.filter(
            loan_request=loan_request
        ).order_by('created_at')

        serializer = RequestHistorySerializer(
            history,
            many=True
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )
