from django.shortcuts import render
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from core.models import CustomUser
from .models import LAWYER
from .serializers import LawyerSerializer
from django.contrib.auth.hashers import make_password
from django.db import transaction
from publicuseraccess.models import Message, PublicUser
from publicuseraccess.serializers import MessageSerializer
from caseadmin.models import CASES

class LawyerRegisterView(APIView):
    """
    Register a new lawyer. This creates a user in the core app and a LAWYER profile.
    """
    def post(self, request):
        data = request.data
        required_fields = ['name', 'email', 'phone', 'cnic', 'lawyer_id', 'address', 'password']
        for field in required_fields:
            if not data.get(field):
                return Response({'error': f'{field} is required.'}, status=400)

        # Check if user/email/cnic/lawyer_id already exists
        if CustomUser.objects.filter(email=data['email']).exists():
            return Response({'error': 'Email already registered.'}, status=400)
        if LAWYER.objects.filter(cnic=data['cnic']).exists():
            return Response({'error': 'CNIC already registered.'}, status=400)
        if LAWYER.objects.filter(lawyer_id=data['lawyer_id']).exists():
            return Response({'error': 'Lawyer ID already registered.'}, status=400)

        # Parse court_access if it's a JSON string
        if isinstance(data.get('court_access'), str):
            import json
            try:
                data['court_access'] = json.loads(data['court_access'])
            except Exception:
                data['court_access'] = [data['court_access']]

        try:
            with transaction.atomic():
                # Create user in core app
                user = CustomUser.objects.create(
                    username=data['email'],
                    email=data['email'],
                    cnic=data['cnic'],
                    password=make_password(data['password']),
                    role='lawyer',  # If you have roles
                   
                )
                # Use serializer for lawyer profile
                serializer = LawyerSerializer(data=data)
                if serializer.is_valid():
                    lawyer = serializer.save()
                    return Response({'success': 'Lawyer registered successfully.', 'lawyer': serializer.data}, status=201)
                else:
                    return Response(serializer.errors, status=400)
        except Exception as e:
            return Response({'error': str(e)}, status=500)

class LawyerSendMessageView(APIView):
    def post(self, request):
        case_id = request.data.get('case_id')
        user_id = request.data.get('user_id')
        lawyer_id = request.data.get('lawyer_id')
        text = request.data.get('message')
        if not (case_id and user_id and lawyer_id and text):
            return Response({'error': 'Missing data'}, status=400)
        msg = Message.objects.create(
            case_id=case_id,
            sender_user_id=None,  # Lawyer is sending, so sender_user is None
            receiver_lawyer_id=lawyer_id,
            text=text
        )
        return Response(MessageSerializer(msg).data, status=201)

class LawyerChatHistoryView(APIView):
    def get(self, request):
        case_id = request.query_params.get('case_id')
        user_id = request.query_params.get('user_id')
        lawyer_id = request.query_params.get('lawyer_id')
        if not (case_id and user_id and lawyer_id):
            return Response({'error': 'Missing data'}, status=400)
        messages = Message.objects.filter(
            case_id=case_id,
            receiver_lawyer_id=lawyer_id,
        ).order_by('timestamp')
        serializer = MessageSerializer(messages, many=True)
        return Response(serializer.data)

class LawyerDetailView(APIView):
    def get(self, request, lawyer_id):
        try:
            lawyer = LAWYER.objects.get(cnic=lawyer_id)
            serializer = LawyerSerializer(lawyer)
            return Response(serializer.data)
        except LAWYER.DoesNotExist:
            return Response({'error': 'Lawyer not found'}, status=404)

class LawyerChatContactsView(APIView):
    """
    Returns all unique (user, case) pairs that have messages with this lawyer.
    """
    def get(self, request, lawyer_id):
        messages = Message.objects.filter(receiver_lawyer=lawyer_id)
        pairs = messages.values('sender_user_id', 'case_id').distinct()
        contacts = []
        seen = set()
        for pair in pairs:
            user = None
            case = None
            user_id = pair['sender_user_id']
            case_id = pair['case_id']
            if not user_id or not case_id:
                continue  # skip if missing data
            key = (str(user_id), str(case_id))
            if key in seen:
                continue  # skip duplicates
            seen.add(key)
            try:
                user = PublicUser.objects.get(id=user_id)
            except PublicUser.DoesNotExist:
                continue
            try:
                case = CASES.objects.get(id=case_id)
            except CASES.DoesNotExist:
                continue
            contacts.append({
                "user_id": str(user_id),
                "user_name": user.name,
                "case_id": str(case_id),
                "case_number": case.case_number,
            })
        return Response(contacts)
