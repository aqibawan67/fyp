from django.shortcuts import render
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from core.models import CustomUser
from django.contrib.auth.hashers import make_password
from django.db import transaction
from .models import PublicUser
from .serializers import PublicUserSerializer
from .models import PublicUser, UserCase
from caseadmin.models import CASES
from lawyer.models import LAWYER
from lawyer.serializers import LawyerSerializer
from .models import Message

from rest_framework.response import Response
from rest_framework import status
from .serializers import MessageSerializer
from caseadmin.serializers import CaseSummarySerializer
from django.http import FileResponse, Http404
import os
import jwt
from django.conf import settings
class LinkCasesByCNICView(APIView):
    def post(self, request):
        cnic = request.data.get('cnic')
        user_id = request.data.get('user_id')
        if not cnic or not user_id:
            return Response({'error': 'cnic and user_id required'}, status=400)
        try:
            user = PublicUser.objects.get(id=user_id)
            cases = CASES.objects.filter(cnic=cnic)
            count = 0
            for case in cases:
                _, created = UserCase.objects.get_or_create(user=user, case=case)
                if created:
                    count += 1
            return Response({'success': f'{count} cases linked to user.'})
        except PublicUser.DoesNotExist:
            return Response({'error': 'User not found'}, status=404)

class PublicUserRegisterView(APIView):
    def post(self, request):
        data = request.data
        required_fields = ['name', 'email', 'cnic', 'phone', 'password']
        for field in required_fields:
            if not data.get(field):
                return Response({'error': f'{field} is required.'}, status=400)
        if CustomUser.objects.filter(email=data['email']).exists():
            return Response({'error': 'Email already registered.'}, status=400)
        try:
            with transaction.atomic():
                user = CustomUser.objects.create(
                    username=data['email'],
                    email=data['email'],
                    cnic=data["cnic"],
                    password=make_password(data['password']),
                    role='public',
                )
                serializer = PublicUserSerializer(data=data)
                if serializer.is_valid():
                    publicuser = serializer.save()
                    return Response({'success': 'Public user registered successfully.', 'publicuser': serializer.data}, status=201)
                else:
                    return Response(serializer.errors, status=400)
        except Exception as e:
            return Response({'error': str(e)}, status=500)

# Create your views here.
class RelatedLawyersView(APIView):
    def get(self, request, user_id):
        try:
            user = PublicUser.objects.get(id=user_id)
            user_cases = UserCase.objects.filter(user=user).select_related('case')
            # Collect all specializations and court_access from cases if needed
            # For now, just show all lawyers (you can filter as needed)
            lawyers = LAWYER.objects.all()
            serializer = LawyerSerializer(lawyers, many=True)
            return Response(serializer.data)
        except PublicUser.DoesNotExist:
            return Response({'error': 'User not found'}, status=404)
        
class NearbyLawyersView(APIView):
    def get(self, request, user_id):
        try:
            user = PublicUser.objects.get(id=user_id)
            city = user.city
            lawyers = LAWYER.objects.filter(address__iexact=city)  # address is used as city in LAWYER
            serializer = LawyerSerializer(lawyers, many=True)
            return Response(serializer.data)
        except PublicUser.DoesNotExist:
            return Response({'error': 'User not found'}, status=404)
    
class PublicUserDetailView(APIView):
    def get(self, request, user_id):
        try:
            user = PublicUser.objects.get(cnic=user_id)
            serializer = PublicUserSerializer(user)
            return Response(serializer.data)
        except PublicUser.DoesNotExist:
            return Response({'error': 'User not found'}, status=404)
    
class UserCasesView(APIView):
    def get(self, request, user_id):
        try:
            user = PublicUser.objects.get(cnic=user_id)
            cases = CASES.objects.filter(cnic=user.cnic)
            serializer = CaseSummarySerializer(cases, many=True)
            return Response(serializer.data)
        except PublicUser.DoesNotExist:
            return Response({'error': 'User not found'}, status=404)
        




class SendMessageView(APIView):
    def post(self, request):
        case_id = request.data.get('case_id')
        lawyer_id = request.data.get('lawyer_id')
        user_id = request.data.get('user_id')
        text = request.data.get('message')
        if not (case_id and lawyer_id and user_id and text):
            return Response({'error': 'Missing data'}, status=400)
        msg = Message.objects.create(
            case_id=case_id,
            sender_user_id=user_id,
            receiver_lawyer_id=lawyer_id,
            text=text
        )
        return Response(MessageSerializer(msg).data, status=201)
    
from django.db.models import Q

class ChatHistoryView(APIView):
    def get(self, request):
        case_id = request.query_params.get('case_id')
        lawyer_id = request.query_params.get('lawyer_id')
        user_id = request.query_params.get('user_id')
        if not (case_id and lawyer_id and user_id):
            return Response({'error': 'Missing data'}, status=400)
        messages = Message.objects.filter(
            case_id=case_id,
            receiver_lawyer_id=lawyer_id
        ).filter(
            Q(sender_user_id=user_id) | Q(sender_user_id=None)
        ).order_by('timestamp')
        serializer = MessageSerializer(messages, many=True)
        return Response(serializer.data)
    


# class PublicUserChatContactsView(APIView):
#     """
#     Returns all unique (lawyer, case) pairs that have messages with this user.
#     """
#     def get(self, request, user_id):
#         from lawyer.models import LAWYER
#         from caseadmin.models import CASES
        
#         # Get all messages where this user is sender
#         messages = Message.objects.filter(sender_user_id=user_id)
#         # Get unique (lawyer, case) pairs
#         pairs = messages.values('receiver_lawyer_id', 'case_id').distinct()
#         contacts = []
#         for pair in pairs:
#             lawyer = None
#             case = None
#             if pair['receiver_lawyer_id']:
#                 try:
#                     lawyer = LAWYER.objects.get(id=pair['receiver_lawyer_id'])
#                 except LAWYER.DoesNotExist:
#                     pass
#             try:
#                 case = CASES.objects.get(id=pair['case_id'])
#             except CASES.DoesNotExist:
#                 pass
#             contacts.append({
#                 "lawyer_id": str(pair['receiver_lawyer_id']),
#                 "lawyer_name": lawyer.name if lawyer else None,
#                 "case_id": str(pair['case_id']),
#                 "case_number": case.case_number if case else None,
#             })
#         return Response(contacts)
    

#     from rest_framework.views import APIView


class PublicUserChatContactsView(APIView):
    """
    Returns all unique (lawyer, case) pairs that have messages with this user.
    """
    def get(self, request, user_id):
        from lawyer.models import LAWYER
        from caseadmin.models import CASES
        
        # Get all messages where this user is sender - FIXED: use sender_user_id instead of id
        messages = Message.objects.filter(sender_user_id=user_id)  # Changed from filter(id=user_id)
        
        # Get unique (lawyer, case) pairs
        pairs = messages.values('receiver_lawyer_id', 'case_id').distinct()
        contacts = []
        seen = set()
        
        for pair in pairs:
            lawyer = None
            case = None
            lawyer_id = pair['receiver_lawyer_id']
            case_id = pair['case_id']
            
            if not lawyer_id or not case_id:
                continue  # skip if missing data
                
            key = (str(lawyer_id), str(case_id))
            if key in seen:
                continue  # skip duplicates
            seen.add(key)
            
            try:
                lawyer = LAWYER.objects.get(id=lawyer_id)
            except LAWYER.DoesNotExist:
                continue
                
            try:
                case = CASES.objects.get(id=case_id)
            except CASES.DoesNotExist:
                continue
                
            contacts.append({
                "lawyer_id": str(lawyer_id),
                "lawyer_name": lawyer.name,
                "case_id": str(case_id),
                "case_number": case.case_number,
            })
        
        return Response(contacts)









class ShareCaseView(APIView):
    def post(self, request):
        case_id = request.data.get('case_id')
        lawyer_id = request.data.get('lawyer_id')
        user_id = request.data.get('user_id')
        # Optionally, get more details if sent
        case_detail = request.data.get('case_detail')
        case_number = request.data.get('case_number')
        fir_number = request.data.get('fir_number')
        fir_upload = request.data.get('fir_upload')
        police_station = request.data.get('police_station')
        date = request.data.get('date')

        # You can save this as a special message in the chat
        from .models import Message
        msg_text = (
            f"Case Details Shared:\n"
            f"Case Number: {case_number}\n"
            f"Detail: {case_detail}\n"
            f"Date: {date}\n"
            f"FIR Number: {fir_number}\n"
            f"Police Station: {police_station}\n"
            f"FIR File: {fir_upload if fir_upload else 'No File'}"
        )
        msg = Message.objects.create(
            case_id=case_id,
            sender_user_id=user_id,
            receiver_lawyer_id=lawyer_id,
            text=msg_text
        )
        return Response({"success": True, "message": "Case details shared."}, status=status.HTTP_201_CREATED)

















class SecureFIRFileView(APIView):
    def get(self, request, filename):
        # JWT Auth check (like your other views)
        auth_header = request.headers.get("Authorization")
        if not auth_header or not auth_header.startswith("Bearer "):
            return Response({"error": "Authorization token is missing or invalid."}, status=status.HTTP_401_UNAUTHORIZED)
        try:
            token = auth_header.split(" ")[1]
            payload = jwt.decode(token, settings.JWT_SECRET, algorithms=["HS256"])
            user_id = payload.get("user_id")
            role = payload.get("role")
            # Example: Only allow forensic or investigator roles
            if not user_id or role not in ["forensic", "investigator", "public"]:
                return Response({"error": "Unauthorized access."}, status=status.HTTP_403_FORBIDDEN)
        except (jwt.ExpiredSignatureError, jwt.InvalidTokenError):
            return Response({"error": "Invalid or expired token."}, status=status.HTTP_401_UNAUTHORIZED)

        # Serve the file if authorized
        file_path = os.path.join(settings.BASE_DIR, "forensic_evidence", "fir_uploads", filename)
        if not os.path.exists(file_path):
            raise Http404("File not found")
        return FileResponse(open(file_path, 'rb'), as_attachment=True, filename=filename)

# class PublicUserChatContactsView(APIView):
#     """
#     Returns all unique (lawyer, case) pairs that have messages with this user.
#     """
#     def get(self, request, user_id):
#         from lawyer.models import LAWYER
#         from caseadmin.models import CASES

#         # Get all messages where this user is sender - use correct field name from model
#         messages = Message.objects.filter(sender_user=user_id)  # Changed from sender_user_id
        
#         # Use correct field names from model
#         pairs = messages.values('receiver_lawyer_id', 'case_id').distinct()
#         contacts = []
        
#         for pair in pairs:
#             lawyer = None
#             case = None
            
#             # Try to get lawyer
#             if pair['receiver_lawyer_id']:
#                 try:
#                     lawyer = LAWYER.objects.get(id=pair['receiver_lawyer_id'])
#                 except LAWYER.DoesNotExist:
#                     continue
                    
#             # Try to get case
#             if pair['case_id']:
#                 try:
#                     case = CASES.objects.get(id=pair['case_id'])
#                 except CASES.DoesNotExist:
#                     continue
            
#             # Only add if both lawyer and case exist
#             if lawyer and case:
#                 contacts.append({
#                     "lawyer_id": str(pair['receiver_lawyer_id']),
#                     "lawyer_name": lawyer.name,
#                     "case_id": str(pair['case_id']),
#                     "case_number": case.case_number,
#                 })
        
#         return Response(contacts)

# class ChatHistoryView(APIView):
#     def get(self, request):
#         case_id = request.query_params.get('case_id')
#         lawyer_id = request.query_params.get('lawyer_id')
#         user_id = request.query_params.get('user_id')
#         if not (case_id and lawyer_id and user_id):
#             return Response({'error': 'Missing data'}, status=400)
#         messages = Message.objects.filter(
#             case=case_id,  # Changed from case_id
#             receiver_lawyer=lawyer_id  # Changed from receiver_lawyer_id
#         ).filter(
#             Q(sender_user=user_id) | Q(sender_user=None)  # Changed from sender_user_id
#         ).order_by('timestamp')
#         serializer = MessageSerializer(messages, many=True)
#         return Response(serializer.data)

# class SendMessageView(APIView):
#     def post(self, request):
#         case_id = request.data.get('case_id')
#         lawyer_id = request.data.get('lawyer_id')
#         user_id = request.data.get('user_id')
#         text = request.data.get('message')
#         if not (case_id and lawyer_id and user_id and text):
#             return Response({'error': 'Missing data'}, status=400)
#         msg = Message.objects.create(
#             case_id=case_id,
#             sender_user_id=user_id,  # Use _id for creation
#             receiver_lawyer_id=lawyer_id,  # Use _id for creation
#             text=text
#         )
#         return Response(MessageSerializer(msg).data, status=201)

# class ShareCaseView(APIView):
#     def post(self, request):
#         case_id = request.data.get('case_id')
#         lawyer_id = request.data.get('lawyer_id')
#         user_id = request.data.get('user_id')
#         # Optionally, get more details if sent
#         case_detail = request.data.get('case_detail')
#         case_number = request.data.get('case_number')
#         fir_number = request.data.get('fir_number')
#         fir_upload = request.data.get('fir_upload')
#         police_station = request.data.get('police_station')
#         date = request.data.get('date')

#         # You can save this as a special message in the chat
#         from .models import Message
#         msg_text = (
#             f"Case Details Shared:\n"
#             f"Case Number: {case_number}\n"
#             f"Detail: {case_detail}\n"
#             f"Date: {date}\n"
#             f"FIR Number: {fir_number}\n"
#             f"Police Station: {police_station}\n"
#             f"FIR File: {fir_upload if fir_upload else 'No File'}"
#         )
#         msg = Message.objects.create(
#             case_id=case_id,
#             sender_user_id=user_id,  # Use _id for creation
#             receiver_lawyer_id=lawyer_id,  # Use _id for creation
#             text=msg_text
#         )
#         return Response({"success": True, "message": "Case details shared."}, status=status.HTTP_201_CREATED)
