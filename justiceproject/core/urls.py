from django.urls import path
from .views import (
    UserCreateView,
    LoginView,
    VerifyOTPView,
    AdminCreateUserView,
    AdminUserListView,
    AdminUserDetailView,
    InvestigatorDashboardView,
    SuperAdminView,
    UserManagerView,  # Ensure this is correctly imported
    CaseCreatorView,
    UserRoleView, 
    UserProfileView,  # Ensure this is correctly imported
 # New view for user role
)

urlpatterns = [
    # Public routes
    path("register/", UserCreateView.as_view(), name="register"),
    path("login/", LoginView.as_view(), name="login"),
    path("verify-otp/", VerifyOTPView.as_view(), name="verify-otp"),

    # Admin routes
    path("admin/create-user/", AdminCreateUserView.as_view(), name="admin-create-user"),
    path("admin/users/", AdminUserListView.as_view(), name="admin-user-list"),
    path("admin/users/<str:user_id>/", AdminUserDetailView.as_view(), name="admin-user-detail"),

    # Role-specific routes
    path("superadmin/", SuperAdminView.as_view(), name="superadmin"),
    path("usermanager/", UserManagerView.as_view(), name="usermanager"),
    path("casecreator/", CaseCreatorView.as_view(), name="casecreator"),

    # Investigator routes
    path("investigator/dashboard/", InvestigatorDashboardView.as_view(), name="investigator-dashboard"),

    # New route for user role
    path('user-role/', UserRoleView.as_view(), name='user-role'),
    path('profile/', UserProfileView.as_view(), name='user-profile'),

]