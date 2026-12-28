from django.urls import path
from .views import LoanRequestCreateView,MyLoanRequestsView,AllLoanRequestsView,ApproveLoanRequestView,RejectLoanRequestView,CancelLoanRequestView,PickupLoanView,ReturnLoanView,MyLoansView,AllLoansView,OverdueLoansView,RequestHistoryView,EquipmentHistoryView

urlpatterns = [
    path('requests/create/', LoanRequestCreateView.as_view(), name='loan-request-create'),
    path('my-requests/', MyLoanRequestsView.as_view(), name='my-loan-requests'),
    path('all-requests/', AllLoanRequestsView.as_view(), name='all-loan-requests'),
    path('<int:request_id>/approve/',ApproveLoanRequestView.as_view(),name='approve-loan-request'),
    path('<int:request_id>/reject/',RejectLoanRequestView.as_view(),name='reject-loan-request'),
    path('<int:request_id>/cancel/',CancelLoanRequestView.as_view(),name='cancel-loan-request'),
    path('<int:request_id>/pickup/',PickupLoanView.as_view(),name='loan-pickup'),
    path('<int:request_id>/return/',ReturnLoanView.as_view(),name='loan-return'),
    path('my-loans/',MyLoansView.as_view(),name='my-loans'),
    path('all-loans/',AllLoansView.as_view(),name='all-loans'),
    path('overdue-loans/',OverdueLoansView.as_view(),name='overdue-loans'),
    path('equipment/<int:equipment_id>/history/',EquipmentHistoryView.as_view(),name='equipment-history'),
    path('<int:request_id>/history/',RequestHistoryView.as_view(),name='request-history'),
]
