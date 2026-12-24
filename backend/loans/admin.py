
from django.contrib import admin
from .models import LoanRequest,RequestHistory

@admin.register(LoanRequest)
class LoanRequestAdmin(admin.ModelAdmin):

    list_display = (
        'employee',
        'equipment',
        'status',
        'requested_at',
        'due_at',
    )

    list_filter = ('status', 'requested_at')

    search_fields = (
        'employee__username',
        'employee__email',
        'equipment__name',
        'equipment__asset_tag',
    )

@admin.register(RequestHistory)
class RequestHistoryAdmin(admin.ModelAdmin):

    list_display = (
        'loan_request',
        'action',
        'performed_by',
        'created_at',
    )

    list_filter = ('action', 'created_at')

    search_fields = (
        'loan_request__equipment__name',
        'performed_by__username',
    )
