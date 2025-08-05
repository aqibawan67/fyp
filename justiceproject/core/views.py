from .decorators import role_required
from .models import CustomUser
from .serializers import UserSerializer
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.contrib.auth.hashers import make_password, check_password
from django.core.mail import send_mail
import random
import jwt
from django.conf import settings
from datetime import datetime, timedelta


class UserCreateView(APIView):
    def post(self, request):
        data = request.data.copy()
        if 'cnic' in data:
            try:
                data['cnic'] = int(data['cnic'])
            except (ValueError, TypeError):
                return Response({'detail': 'Invalid CNIC format'}, status=status.HTTP_400_BAD_REQUEST)
        data['password'] = make_password(data['password'])
        serializer = UserSerializer(data=data)
        if serializer.is_valid():
            user = serializer.save()
            return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)
        return Response({'detail': serializer.errors}, status=status.HTTP_400_BAD_REQUEST)


class LoginView(APIView):
    def post(self, request):
        email = request.data.get('email')
        password = request.data.get('password')
        try:
            user = CustomUser.objects.get(email=email)
            if check_password(password, user.password):
                otp = str(random.randint(100000, 999999))
                user.otp = otp
                print(f"Generated OTP for {user.username}: {otp}")  # Debugging line
                user.otp_verified = False
                user.save()
                send_mail(
                    subject='Your OTP Code',
                    message=f'Your OTP code is: {otp}',
                    from_email='artclasses@comradehusnain.art',
                    recipient_list=[user.email],
                    fail_silently=False,
                )
                return Response({'detail': 'OTP sent to your email', 'user_id': str(user.id)})
            else:
                return Response({'detail': 'Invalid credentials'}, status=400)
        except CustomUser.DoesNotExist:
            return Response({'detail': 'Invalid credentials'}, status=400)


class VerifyOTPView(APIView):
    def post(self, request):
        user_id = request.data.get('user_id')
        otp = request.data.get('otp')
        try:
            user = CustomUser.objects.get(id=user_id)
            if user.otp == otp:
                user.otp_verified = True
                user.save()
                payload = {
                    'user_id': str(user.id),
                    'role': user.role,
                    'exp': datetime.utcnow() + timedelta(hours=12)
                }
                token = jwt.encode(payload, settings.JWT_SECRET, algorithm='HS256')
                return Response({
                    'detail': 'OTP verified',
                    'role': user.role,
                    'token': token,
                    'user': {
                        'id': str(user.id),
                        'username': user.username,
                        'email': user.email,
                        'role': user.role,
                        'city': user.city,
                        'police_station': user.police_station
                    }
                })
            else:
                return Response({'detail': 'Invalid OTP'}, status=400)
        except CustomUser.DoesNotExist:
            return Response({'detail': 'User not found'}, status=400)


class AdminCreateUserView(APIView):
    @role_required(["superadmin", "usermanager"])
    def post(self, request):
        data = request.data.copy()
        
        # Print the raw received data for debugging
        # print("Received data:", data)
        
        # Handle password hashing
        if 'password' in data:
            data['password'] = make_password(data['password'])
            
        serializer = UserSerializer(data=data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        # Print and return detailed validation errors
        print("Validation errors:", serializer.errors)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class AdminUserListView(APIView):
    @role_required(["superadmin", "usermanager"])
    def get(self, request):
        users = CustomUser.objects.exclude(role="superadmin")
        serializer = UserSerializer(users, many=True)
        return Response(serializer.data)


class AdminUserDetailView(APIView):
    @role_required(["superadmin", "usermanager"])
    def put(self, request, user_id):
        try:
            user = CustomUser.objects.get(id=user_id)
            serializer = UserSerializer(user, data=request.data, partial=True)
            if serializer.is_valid():
                serializer.save()
                return Response(serializer.data)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        except CustomUser.DoesNotExist:
            return Response({'detail': 'User not found'}, status=status.HTTP_404_NOT_FOUND)    @role_required(["superadmin", "usermanager"])
    def delete(self, request, user_id):
        try:
            user = CustomUser.objects.get(id=user_id)
            user.delete()
            return Response({'detail': 'User deleted'})
        except CustomUser.DoesNotExist:
            return Response({'detail': 'User not found'}, status=status.HTTP_404_NOT_FOUND)


class InvestigatorDashboardView(APIView):
    @role_required(["investigator"])
    def get(self, request):
        investigator = CustomUser.objects.get(id=request.user_id)
        return Response({
            'investigator': {
                'id': str(investigator.id),
                'username': investigator.username,
                'email': investigator.email,
                'role': investigator.role,
                'police_station': investigator.police_station,
                'city': investigator.city
            }
        })


class SuperAdminView(APIView):
    @role_required(["superadmin"])
    def get(self, request):
        users = CustomUser.objects.all()
        serializer = UserSerializer(users, many=True)
        return Response(serializer.data)


class CaseCreatorView(APIView):
    @role_required(["superadmin", "casecreator"])
    def post(self, request):
        case_data = request.data
        return Response({"detail": "Case created successfully!"})


class UserManagerView(APIView):
    @role_required(["superadmin", "usermanager"])
    def get(self, request):
        users = CustomUser.objects.exclude(role="superadmin")
        serializer = UserSerializer(users, many=True)
        return Response(serializer.data)


class UserRoleView(APIView):
    def get(self, request):
        print("Request received at /api/user-role/")
        token = request.headers.get('Authorization')
        if not token:
            return Response({"error": "Authentication token is missing"}, status=401)

        try:
            # Decode the token (assuming JWT)
            payload = jwt.decode(token.split("Bearer ")[-1], settings.JWT_SECRET, algorithms=["HS256"])
            user_id = payload.get("user_id")
            user = CustomUser.objects.get(id=user_id)
            return Response({
                "id": str(user.id),  # Convert ObjectId to string
                "email": user.email,
                "cnic": user.cnic,
                "role": user.role,
                "username": user.username,
            })
        except jwt.ExpiredSignatureError:
            return Response({"error": "Token has expired"}, status=401)
        except jwt.InvalidTokenError:
            return Response({"error": "Invalid token"}, status=401)
        except CustomUser.DoesNotExist:
            return Response({"error": "User not found"}, status=404)
        except Exception as e:
            return Response({"error": str(e)}, status=400)


class UserProfileView(APIView):
    def get(self, request):
        print("Request received at /api/user-profile/")
        token = request.headers.get('Authorization')
        if not token:
            return Response({"error": "Authentication token is missing"}, status=401)

        try:
            # Decode the token (assuming JWT)
            payload = jwt.decode(token.split("Bearer ")[-1], settings.JWT_SECRET, algorithms=["HS256"])
            user_id = payload.get("user_id")
            user = CustomUser.objects.get(id=user_id)
            
            # Return detailed user profile data
            return Response({
                "id": str(user.id),
                "username": user.username,
                "email": user.email,
                "role": user.role,
                "city": user.city,
                "police_station": user.police_station,
                "department": user.department if hasattr(user, 'department') else None,  # Optional field
            })
        except jwt.ExpiredSignatureError:
            return Response({"error": "Token has expired"}, status=401)
        except jwt.InvalidTokenError:
            return Response({"error": "Invalid token"}, status=401)
        except CustomUser.DoesNotExist:
            return Response({"error": "User not found"}, status=404)
        except Exception as e:
            return Response({"error": str(e)}, status=400)
