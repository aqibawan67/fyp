from django.shortcuts import render
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from forensic.models import ForensicEvidence, UserCaseAssignment
from caseadmin.models import CASES
from core.models import CustomUser
from investigator.serializers import EvidenceRequestSerializer  # Import your serializer
import jwt
from django.conf import settings
import logging
from forensic.serializers import ForensicEvidenceSerializer
from investigator.models import EvidenceRequest
import json

logger = logging.getLogger(__name__)


class AssignCasesToForensicUsersView(APIView):
    def get(self, request):
        try:
            # Fetch all cases
            all_cases = CASES.objects.all()

            # Prepare a dictionary to store forensic users and their assigned cases
            forensic_user_cases = {}

            # Iterate through all cases
            for case in all_cases:
                # Get the list of user IDs from the assigned_to field
                assigned_user_ids = case.assigned_to
                
                # Handle different data types for assigned_to field
                if isinstance(assigned_user_ids, str):
                    try:
                        # Try to parse JSON string
                        assigned_user_ids = json.loads(assigned_user_ids)
                    except json.JSONDecodeError:
                        # If it's not JSON, treat as single ID
                        assigned_user_ids = [assigned_user_ids]
                elif not isinstance(assigned_user_ids, (list, tuple)):
                    # If it's neither string nor list, convert to list
                    assigned_user_ids = [assigned_user_ids] if assigned_user_ids else []

                # Ensure we have a list
                if not assigned_user_ids:
                    continue

                # Iterate through each user ID
                for user_id in assigned_user_ids:
                    try:
                        # Clean the user_id (remove quotes if present)
                        if isinstance(user_id, str):
                            user_id = user_id.strip().strip('"').strip("'")
                        
                        # Skip empty IDs
                        if not user_id:
                            continue
                            
                        # Fetch the user details from the CustomUser model
                        user = CustomUser.objects.get(id=user_id)

                        # Check if the user's role is forensic
                        if user.role == "forensic":
                            # Create or get the assignment in the UserCaseAssignment model
                            assignment, created = UserCaseAssignment.objects.get_or_create(
                                user_id=user,
                                case_id=case,
                                defaults={"assigned_by": "admin_user", "status": "active"}
                            )

                            # Add the case to the forensic user's account
                            if str(user.id) not in forensic_user_cases:
                                forensic_user_cases[str(user.id)] = {
                                    "user_details": {
                                        "id": str(user.id),
                                        "username": user.username,
                                        "email": user.email,
                                        "role": user.role,
                                    },
                                    "assigned_cases": [],
                                }
                            forensic_user_cases[str(user.id)]["assigned_cases"].append({
                                "case_id": str(case.id),        
                                "case_detail": case.case_detail,
                                "case_number": case.case_number,  # Include case number
                                "date": case.date,
                                "location": case.location,
                                "city": case.city,
                                "town": case.town,
                                "police_station": case.police_station,
                                "status": assignment.status,          # <-- use assignment status
                                "assigned_at": assignment.assigned_date,  # Include assignment date
                                "assignment_id": str(assignment.id),  # <-- add this line
                            })
                    except CustomUser.DoesNotExist:
                        # Log the error and skip if the user does not exist
                        logger.warning(f"User with ID {user_id} not found")
                        continue
                    except Exception as e:
                        # Log any other errors with user processing
                        logger.error(f"Error processing user {user_id}: {str(e)}")
                        continue

            # If no forensic users are found
            if not forensic_user_cases:
                return Response({"message": "No cases assigned to forensic users."}, status=status.HTTP_200_OK)

            # Return the forensic users and their assigned cases
            return Response(forensic_user_cases, status=status.HTTP_200_OK)

        except Exception as e:
            logger.error(f"Error in AssignCasesToForensicUsersView: {str(e)}")
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class UploadEvidenceView(APIView):
    def post(self, request):
        try:
            # Extract the token from the Authorization header
            auth_header = request.headers.get("Authorization")
            if not auth_header or not auth_header.startswith("Bearer "):
                return Response({"error": "Authorization token is missing or invalid."}, status=status.HTTP_401_UNAUTHORIZED)

            token = auth_header.split(" ")[1]

            try:
                # Decode the JWT token
                payload = jwt.decode(token, settings.JWT_SECRET, algorithms=["HS256"])
                user_id = payload.get("user_id")
                role = payload.get("role")
                if not user_id or role != "forensic":
                    return Response({"error": "Unauthorized access."}, status=status.HTTP_403_FORBIDDEN)

                # Fetch the user from the database
                user = CustomUser.objects.get(id=user_id)
            except (jwt.ExpiredSignatureError, jwt.InvalidTokenError, CustomUser.DoesNotExist):
                return Response({"error": "Invalid or expired token."}, status=status.HTTP_401_UNAUTHORIZED)

            # Validate input data
            data = request.data.copy()
            case_id = data.get("case_id")
            if not case_id:
                return Response({"error": "case_id is required."}, status=status.HTTP_400_BAD_REQUEST)

            # Check if the case exists and is assigned to the user
            try:
                case = CASES.objects.get(id=case_id)
            except CASES.DoesNotExist:
                return Response({"error": "Case not found."}, status=status.HTTP_404_NOT_FOUND)

            assigned_cases = UserCaseAssignment.objects.filter(user_id=user, case_id=case)
            if not assigned_cases.exists():
                return Response({"error": "You are not assigned to this case."}, status=status.HTTP_403_FORBIDDEN)

            # Prepare evidence data
            data["collected_by"] = user.username
            
            serializer = ForensicEvidenceSerializer(data=data)
            if serializer.is_valid():
                evidence = serializer.save()

                # Convert ObjectId fields to strings in the response
                response_data = {
                    "message": "Forensic evidence created successfully.",
                    "evidence_id": str(evidence.id),  # Convert ObjectId to string
                }
                return Response(response_data, status=status.HTTP_201_CREATED)

            # Log validation errors
            logger.error(f"Validation Errors: {serializer.errors}")
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        except Exception as e:
            logger.error(f"Error: {e}")
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class RetrieveEvidenceView(APIView):
    def get(self, request, case_id):
        try:
            # Check if the case exists
            try:
                case = CASES.objects.get(id=case_id)
            except CASES.DoesNotExist:
                return Response({"error": "Case not found."}, status=status.HTTP_404_NOT_FOUND)

            # Retrieve all evidence associated with the case
            evidence_list = ForensicEvidence.objects.filter(case_id=case)

            # Serialize the evidence data
            evidence_data = []
            for evidence in evidence_list:
                evidence_data.append({
                    "evidence_id": str(evidence.id),  # Convert ObjectId to string
                    "evidence_type": evidence.evidence_type,
                    "description": evidence.description,
                    "hash_value": evidence.hash_value,
                    "image": evidence.image.url if evidence.image else None,
                    "video": evidence.video.url if evidence.video else None,
                    "audio": evidence.audio.url if evidence.audio else None,
                    "collected_by": evidence.collected_by,
                    "collection_date": evidence.collection_date,
                    "location": evidence.location,
                })

            # Return the evidence data
            return Response({
                "case_id": str(case.id),
                "case_detail": case.case_detail,
                "case_number": case.case_number,
                "evidence": evidence_data
            }, status=status.HTTP_200_OK)

        except Exception as e:
            logger.error(f"Error: {e}")
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class UpdateAssignmentStatusView(APIView):
    def post(self, request):
        try:
            assignment_id = request.data.get("assignment_id")
            new_status = request.data.get("status")  # e.g., "completed", "active", "pending"
            if not assignment_id or not new_status:
                return Response({"error": "assignment_id and status are required."}, status=status.HTTP_400_BAD_REQUEST)

            try:
                assignment = UserCaseAssignment.objects.get(id=assignment_id)
            except UserCaseAssignment.DoesNotExist:
                return Response({"error": "Assignment not found."}, status=status.HTTP_404_NOT_FOUND)

            assignment.status = new_status
            assignment.save()
            return Response({"message": "Assignment status updated successfully."}, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class ForensicEvidenceRequestListView(APIView):
    def get(self, request):
        # Authenticate forensic user
        auth_header = request.headers.get("Authorization")
        if not auth_header or not auth_header.startswith("Bearer "):
            return Response({"error": "Authorization token is missing or invalid."}, status=status.HTTP_401_UNAUTHORIZED)
        try:
            token = auth_header.split(" ")[1]
            payload = jwt.decode(token, settings.JWT_SECRET, algorithms=["HS256"])
            user_id = payload.get("user_id")
            role = payload.get("role")
            if not user_id or role != "forensic":
                return Response({"error": "Unauthorized access."}, status=status.HTTP_403_FORBIDDEN)
        except (jwt.ExpiredSignatureError, jwt.InvalidTokenError):
            return Response({"error": "Invalid or expired token."}, status=status.HTTP_401_UNAUTHORIZED)

        # Fetch all requests for this forensic user
        requests = EvidenceRequest.objects.filter(forensic_user_id=str(user_id))
        serializer = EvidenceRequestSerializer(requests, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

class UpdateEvidenceRequestStatusView(APIView):
    def post(self, request, request_id):
        try:
            evidence_request = EvidenceRequest.objects.get(id=request_id)
            new_status = request.data.get("status")
            if new_status not in ["pending", "approved", "delayed", "need_more_time"]:
                return Response({"error": "Invalid status."}, status=status.HTTP_400_BAD_REQUEST)
            evidence_request.status = new_status
            evidence_request.save()
            return Response({"message": "Status updated."}, status=status.HTTP_200_OK)
        except EvidenceRequest.DoesNotExist:
            return Response({"error": "Request not found."}, status=status.HTTP_404_NOT_FOUND)

from .models import SharedForensicEvidence

class ShareForensicEvidenceView(APIView):
    def post(self, request):
        evidence_id = request.data.get("evidence_id")
        investigator_id = request.data.get("investigator_id")
        case_id = request.data.get("case_id")
        if not all([evidence_id, investigator_id, case_id]):
            return Response({"error": "Missing fields."}, status=status.HTTP_400_BAD_REQUEST)
        try:
            evidence = ForensicEvidence.objects.get(id=evidence_id)
            shared = SharedForensicEvidence.objects.create(
                evidence=evidence,
                investigator_id=investigator_id,
                case_id=case_id,
                
            )
            return Response({"message": "Evidence shared."}, status=status.HTTP_201_CREATED)
        except ForensicEvidence.DoesNotExist:
            return Response({"error": "Evidence not found."}, status=status.HTTP_404_NOT_FOUND)

class ListSharedEvidenceView(APIView):
    def get(self, request, case_id, investigator_id):
        shared = SharedForensicEvidence.objects.filter(case_id=case_id, investigator_id=investigator_id)
        evidences = [s.evidence for s in shared]
        serializer = ForensicEvidenceSerializer(evidences, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)



# Add this to your forensic/views.py (create the file if it doesn't exist)

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.utils import timezone
from django.db import models
from .models import ForensicNotification

class ForensicNotificationsView(APIView):
    """Get and manage forensic notifications"""
    
    def get(self, request, forensic_id):
        """Get notifications for forensic team"""
        try:
            # Get notifications for this forensic user or general notifications
            notifications = ForensicNotification.objects.filter(
                models.Q(forensic_id=forensic_id) | models.Q(forensic_id__isnull=True)
            ).order_by('-created_at')
            
            notifications_data = []
            for notification in notifications:
                notifications_data.append({
                    'id': str(notification.id),
                    'title': notification.title,
                    'message': notification.message,
                    'notification_type': notification.notification_type,
                    'is_read': notification.is_read,
                    'priority': notification.priority,
                    'related_case_id': notification.related_case_id,
                    'created_at': notification.created_at.isoformat(),
                    'read_at': notification.read_at.isoformat() if notification.read_at else None,
                })
            
            return Response({
                'notifications': notifications_data,
                'unread_count': notifications.filter(is_read=False).count()
            })
            
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    def patch(self, request, forensic_id, notification_id):
        """Mark notification as read"""
        try:
            notification = ForensicNotification.objects.get(
                id=notification_id,
                forensic_id__in=[forensic_id, None]
            )
            notification.is_read = True
            notification.read_at = timezone.now()
            notification.save()
            
            return Response({'message': 'Notification marked as read'})
            
        except ForensicNotification.DoesNotExist:
            return Response({'error': 'Notification not found'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

# Update forensic/views.py
from .services import EvidenceUploadService
# Add these imports at the top of forensic/views.py
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.http import JsonResponse

# Add these views to your existing forensic/views.py file

# Replace the UploadForensicEvidenceView in forensic/views.py

class UploadForensicEvidenceView(APIView):
    def post(self, request):
        """Upload evidence with blockchain integration"""
        try:
            print("📥 Upload request received")
            print("📄 Request data:", request.data)
            print("📁 Files:", request.FILES)
            
            # Extract data
            case_id = request.data.get('case_id')
            evidence_type = request.data.get('evidence_type')
            description = request.data.get('description')
            collected_by = request.data.get('collected_by')
            location = request.data.get('location')
            
            video_file = request.FILES.get('video')  # Your frontend sends 'video' field
            
            # Validation
            if not video_file:
                return Response({
                    'error': 'No file uploaded'
                }, status=status.HTTP_400_BAD_REQUEST)

            if not case_id:
                return Response({
                    'error': 'case_id is required'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Check if case exists
            try:
                case = CASES.objects.get(id=case_id)
            except CASES.DoesNotExist:
                return Response({
                    'error': 'Case not found'
                }, status=status.HTTP_404_NOT_FOUND)

            print(f"🎬 Processing file: {video_file.name} ({video_file.size} bytes)")

            # Step 1: Create evidence record (your existing model)
            evidence = ForensicEvidence.objects.create(
                case_id_id=case_id,
                evidence_type=evidence_type or "Digital Evidence",
                description=description or "Evidence uploaded via blockchain system",
                collected_by=collected_by or "Forensic User",
                location=location or "Unknown Location",
                video=video_file  # Store file normally
            )

            print(f"📋 Created evidence record: {evidence.id}")

            # Step 2: Process upload to NFT Storage + Blockchain
            from .services import EvidenceUploadService
            result = EvidenceUploadService.upload_evidence_complete_flow(evidence.id)
            
            if result['success']:
                print(f"✅ Upload successful: {result}")
                return Response({
                    'message': 'Evidence uploaded successfully',
                    'evidence_id': result['evidence_id'],
                    'ipfs_hash': result['ipfs_hash'],
                    'ipfs_url': result['ipfs_url'],
                    'blockchain_tx': result['blockchain_tx'],
                    'blockchain_url': result['blockchain_url'],
                    'blockchain_status': result['blockchain_status'],
                    'filename': video_file.name
                }, status=status.HTTP_201_CREATED)
            else:
                print(f"❌ Upload failed: {result}")
                return Response({
                    'error': 'Upload process failed',
                    'details': result['error']
                }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
                
        except Exception as e:
            print(f"💥 Exception in upload: {str(e)}")
            import traceback
            traceback.print_exc()
            return Response({
                'error': f'Upload failed: {str(e)}'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
class EvidenceBlockchainStatusView(APIView):
    def get(self, request, evidence_id):
        """Check blockchain status for evidence"""
        try:
            # For now, return test data
            # TODO: Replace with actual blockchain status check
            return Response({
                'evidence_id': evidence_id,
                'ipfs_hash': 'QmTestHash123',
                'blockchain_records': [{
                    'id': 'test_record_123',
                    'ipfs_hash': 'QmTestHash123',
                    'blockchain_status': 'uploaded',
                    'blockchain_tx_hash': '0xtest123',
                    'blockchain_url': 'https://sepolia.etherscan.io/tx/0xtest123',
                    'upload_started_at': '2025-06-28T06:45:00Z',
                    'upload_completed_at': '2025-06-28T06:46:00Z',
                    'error': None
                }]
            })
            
        except Exception as e:
            return Response({
                'error': str(e)
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)