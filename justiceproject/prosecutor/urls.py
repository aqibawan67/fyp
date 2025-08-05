from django.urls import path
from .views import (
    ProsecutorDashboardView,
    ProsecutorCaseActionView,
    SendToJudgeView,
    ProsecutorCaseStatusView,
    AvailableJudgesView,
    CreateProsecutorCaseView,
    PendingProsecutorRequestsView,
    ProsecutorNotificationsView
)

urlpatterns = [
    path('dashboard/<str:prosecutor_id>/', ProsecutorDashboardView.as_view(), name='prosecutor-dashboard'),
    path('case-action/', ProsecutorCaseActionView.as_view(), name='prosecutor-case-action'),
    path('send-to-judge/', SendToJudgeView.as_view(), name='send-to-judge'),
    path('case-status/<str:prosecutor_id>/', ProsecutorCaseStatusView.as_view(), name='prosecutor-case-status'),
    path('available-judges/', AvailableJudgesView.as_view(), name='available-judges'),
    path('create-case/', CreateProsecutorCaseView.as_view(), name='create-prosecutor-case'),
    path('pending-requests/', PendingProsecutorRequestsView.as_view(), name='pending-prosecutor-requests'),
    path('notifications/<str:prosecutor_id>/', ProsecutorNotificationsView.as_view(), name='prosecutor-notifications'),
    path('notifications/<str:prosecutor_id>/<str:notification_id>/read/', ProsecutorNotificationsView.as_view(), name='mark-prosecutor-notification-read'),

]