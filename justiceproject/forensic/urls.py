from django.urls import path
from .views import AssignCasesToForensicUsersView,UploadEvidenceView,RetrieveEvidenceView,UpdateAssignmentStatusView,ForensicEvidenceRequestListView,UpdateEvidenceRequestStatusView,ShareForensicEvidenceView,ListSharedEvidenceView,ForensicNotificationsView,UploadForensicEvidenceView,EvidenceBlockchainStatusView

urlpatterns = [
    path('assign-cases/', AssignCasesToForensicUsersView.as_view(), name='assign_cases_to_forensic_users'),
    path('create-evidence/', UploadEvidenceView.as_view(), name='create_evidence'),
    path('evidence/<str:case_id>/', RetrieveEvidenceView.as_view(), name='retrieve-evidence'),
    path('update-assignment-status/', UpdateAssignmentStatusView.as_view(), name='update-assignment-status'),
    path('evidence-requests/', ForensicEvidenceRequestListView.as_view()),
    path('evidence-request/<str:request_id>/update-status/', UpdateEvidenceRequestStatusView.as_view()),
    path('share-evidence/', ShareForensicEvidenceView.as_view()),
    path('shared-evidence/<str:case_id>/<str:investigator_id>/', ListSharedEvidenceView.as_view()),
    path('notifications/<str:forensic_id>/', ForensicNotificationsView.as_view(), name='forensic-notifications'),
    path('notifications/<str:forensic_id>/<str:notification_id>/read/', ForensicNotificationsView.as_view(), name='mark-forensic-notification-read'),
# Add to forensic/urls.py

    path('evidence/upload/', UploadForensicEvidenceView.as_view(), name='upload-evidence'),
    path('evidences/<str:evidence_id>/blockchain-status/', EvidenceBlockchainStatusView.as_view(), name='blockchain-status'),

]
