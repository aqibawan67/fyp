from django.urls import path
from .views import PublicUserRegisterView,LinkCasesByCNICView, RelatedLawyersView, NearbyLawyersView,PublicUserDetailView, UserCasesView, SendMessageView, ChatHistoryView,PublicUserChatContactsView,ShareCaseView,SecureFIRFileView


urlpatterns = [
    path('register/', PublicUserRegisterView.as_view(), name='publicuser-register'),
    
    path('link-cases/', LinkCasesByCNICView.as_view(), name='link-cases'),
    path('related-lawyers/<str:user_id>/', RelatedLawyersView.as_view(), name='related-lawyers'),
    path('nearby-lawyers/<str:user_id>/', NearbyLawyersView.as_view(), name='nearby-lawyers'),
    path('profile/<str:user_id>/', PublicUserDetailView.as_view(), name='publicuser-profile'),
    path('user-cases/<str:user_id>/', UserCasesView.as_view(), name='user-cases'),
    path('send-message/', SendMessageView.as_view(), name='send-message'),
    path('chat-history/', ChatHistoryView.as_view(), name='chat-history'),
    path('chatcontacts/<str:user_id>/', PublicUserChatContactsView.as_view(), name='publicuser-chat-contacts'),
    path('share-case/', ShareCaseView.as_view(), name='publicuser-share-case'),
    path('secure-fir/<str:filename>/', SecureFIRFileView.as_view(), name='secure-fir-file'),



]