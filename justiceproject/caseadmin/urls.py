from django.urls import path
from .views import  AssignLawyerToCaseView, CreateCaseView, CityTownListView, CaseStatsView, PendingCasesWithDaysView,caseslistView,checkdetailAssigned, case_notifications,LocationsDataView,CaseLawyerAssignmentView,AssignLawyerToCaseView,RemoveLawyerFromCaseView,LawyerDetailView,LawyersStatsView

urlpatterns = [
    # path('dashboard/', AdminDashboardView.as_view(), name='admin-dashboard'),
    path('cases/create/', CreateCaseView.as_view(), name='create-case'),
    path('cities-towns/', CityTownListView.as_view(), name='cities-towns'),
    path('cases/stats/', CaseStatsView.as_view(), name='cases-stats'),
    path('cases/list/',caseslistView.as_view(), name='cases-list'),
    path('cases/pending-days/', PendingCasesWithDaysView.as_view(), name='cases-pending-days'),
    path('cases/check-assigned/', checkdetailAssigned.as_view(), name='check-assigned'),
    path('case-notifications/', case_notifications, name='case_notifications'),
    path('locations-data/', LocationsDataView.as_view(), name='locations-data'),
    path('case-lawyer-assignment/', CaseLawyerAssignmentView.as_view(), name='case-lawyer-assignment'),
    path('assign-lawyer/', AssignLawyerToCaseView.as_view(), name='assign-lawyer'),
    path('remove-lawyer/', RemoveLawyerFromCaseView.as_view(), name='remove-lawyer'),
    path('lawyer-detail/<str:lawyer_id>/', LawyerDetailView.as_view(), name='lawyer-detail'),
    path('lawyers-stats/', LawyersStatsView.as_view(), name='lawyers-stats'),
]