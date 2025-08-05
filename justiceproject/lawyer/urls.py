from django.urls import path
from .views import (
    LawyerRegisterView, LawyerSendMessageView, LawyerChatHistoryView, LawyerDetailView, LawyerChatContactsView
)

urlpatterns = [
    path('register/', LawyerRegisterView.as_view(), name='lawyer-register'),
    path('sendmessage/', LawyerSendMessageView.as_view(), name='lawyer-send-message'),
    path('chathistory/', LawyerChatHistoryView.as_view(), name='lawyer-chat-history'),
    path('profile/<str:lawyer_id>/', LawyerDetailView.as_view(), name='lawyer-profile'),
    path('chatcontacts/<str:lawyer_id>/', LawyerChatContactsView.as_view(), name='lawyer-chat-contacts'),
]