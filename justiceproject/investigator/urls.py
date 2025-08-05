from django.urls import path
from .views import (
    InvestigatorEvidenceUploadView,
    InvestigatorEvidenceListView,
    EvidenceRequestView,
    AssignCasesToInvestigatorUsersView,
    EvidenceRequestStatusView,
    ForensicSharedEvidenceView,
    SendCaseToProsecutorView,
    GetProsecutorRequestsView,
    GetAvailableProsecutorsView,
    CheckCaseProsecutorStatusView,
    AssignToProsecutorView,
    ResubmitCaseView,
    GetProsecutorFeedbackView,
    AssignToProsecutorView,
    InvestigatorNotificationsView
)

urlpatterns = [
    # Evidence endpoints
    path('evidence/upload/', InvestigatorEvidenceUploadView.as_view(), name='investigator_evidence_upload'),
    path('assign-to-prosecutor/', AssignToProsecutorView.as_view(), name='assign_to_prosecutor'),

    # Multiple patterns for evidence list to match frontend calls
    path('evidence/list/<str:case_id>/', InvestigatorEvidenceListView.as_view(), name='investigator_evidence_list'),
    path('evidence/<str:case_id>/', InvestigatorEvidenceListView.as_view(), name='investigator_evidence_list_short'),
    
    # Evidence request endpoints (both old and new patterns for compatibility)
    path('evidence/request/', EvidenceRequestView.as_view(), name='evidence_request'),
    path('evidence/request/<str:case_id>/', EvidenceRequestView.as_view(), name='evidence_request_by_case'),
    
    # Add these patterns to match your frontend calls
    path('request/', EvidenceRequestView.as_view(), name='evidence_request_short'),
    path('request/<str:case_id>/', EvidenceRequestView.as_view(), name='evidence_request_by_case_short'),
    
    path('assign-cases/', AssignCasesToInvestigatorUsersView.as_view(), name='assign_cases_to_investigators'),
    
    # Request status endpoints (multiple patterns for compatibility)
    path('evidence/request-status/', EvidenceRequestStatusView.as_view(), name='evidence_request_status'),
    path('request/status/', EvidenceRequestStatusView.as_view(), name='evidence_request_status_short'),
    
    path('forensic-evidence/shared/', ForensicSharedEvidenceView.as_view(), name='shared_forensic_evidence'),
    
    # Prosecutor-related endpoints
    path('send-to-prosecutor/', SendCaseToProsecutorView.as_view(), name='send_case_to_prosecutor'),
    path('prosecutor-requests/', GetProsecutorRequestsView.as_view(), name='get_prosecutor_requests'),
    path('available-prosecutors/', GetAvailableProsecutorsView.as_view(), name='get_available_prosecutors'),
    path('case-prosecutor-status/', CheckCaseProsecutorStatusView.as_view(), name='check_case_prosecutor_status'),
    path('notifications/<str:investigator_id>/', InvestigatorNotificationsView.as_view(), name='investigator-notifications'),
    path('notifications/<str:investigator_id>/<str:notification_id>/read/', InvestigatorNotificationsView.as_view(), name='mark-investigator-notification-read'),
    path('prosecutor-feedback/', GetProsecutorFeedbackView.as_view(), name='get_prosecutor_feedback'),
    path('resubmit-case/', ResubmitCaseView.as_view(), name='resubmit_case'),
    path('assign-to-prosecutor/', AssignToProsecutorView.as_view(), name='assign_to_prosecutor'),
]