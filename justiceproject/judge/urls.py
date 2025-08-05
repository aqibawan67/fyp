from django.urls import path
from .views import (
    JudgeDashboardView,
    JudgeAllCasesView,
    JudgeCaseReviewView,
    JudgeCaseReviewView,
    
    JudgeProfileView,
    JudgeNotificationsView,
    CaseReportRequestView,
    JudgeRemarksHistoryView,
    JudgeAllCommunicationsView,

)

urlpatterns = [
    path('update-case/', JudgeCaseReviewView.as_view(), name='judge_update_case'),  # Add this line

    path('dashboard/<str:judge_id>/', JudgeDashboardView.as_view(), name='judge-dashboard'),
    path('cases/<str:judge_id>/', JudgeAllCasesView.as_view(), name='judge-all-cases'),
    path('case-review/', JudgeCaseReviewView.as_view(), name='judge-case-review'),
    path('profile/<str:judge_id>/', JudgeProfileView.as_view(), name='judge-profile'),
    path('notifications/<str:judge_id>/', JudgeNotificationsView.as_view(), name='judge-notifications'),
    path('notifications/<str:judge_id>/<str:notification_id>/', JudgeNotificationsView.as_view(), name='mark-notification-read'),
    path('report-requests/', CaseReportRequestView.as_view(), name='case-report-request'),
    path('report-requests/<str:judge_id>/', CaseReportRequestView.as_view(), name='judge-report-requests'),
    path('remarks-history/<str:judge_id>/', JudgeRemarksHistoryView.as_view(), name='judge-remarks-history'),
    path('all-communications/<str:judge_id>/', JudgeAllCommunicationsView.as_view(), name='judge-all-communications'),
    path('request-report/', CaseReportRequestView.as_view(), name='judge-request-report'),  # ADD THIS LINE
    path('report-requests/', CaseReportRequestView.as_view(), name='case-report-request'),
    path('report-requests/<str:judge_id>/', CaseReportRequestView.as_view(), name='judge-report-requests'),
    
]