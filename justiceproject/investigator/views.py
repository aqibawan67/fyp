from django.shortcuts import render
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from .models import InvestigatorEvidence, EvidenceRequest, InvestigatorCaseAssignment,InvestigatorNotification
from .serializers import InvestigatorEvidenceSerializer, EvidenceRequestSerializer
from core.models import CustomUser
from caseadmin.models import CASES
from prosecutor.models import ProsecutorCaseRequest, ProsecutorProfile  # Import prosecutor models
from django.core.mail import send_mail
from django.conf import settings
import logging
import json
import jwt
from django.utils import timezone

# Create logger for debugging
logger = logging.getLogger(__name__)

class InvestigatorEvidenceUploadView(APIView):
    def post(self, request):
        try:
            auth_header = request.headers.get("Authorization")
            if not auth_header or not auth_header.startswith("Bearer "):
                return Response({"error": "Authorization token is missing or invalid."}, status=status.HTTP_401_UNAUTHORIZED)
            # You can decode token here if you want, or just use uploaded_by from request.data

            data = request.data.copy()
            case_id = data.get("case_id")
            investigator_id = data.get("uploaded_by")
            if not case_id or not investigator_id:
                return Response({"error": "case_id and uploaded_by are required."}, status=status.HTTP_400_BAD_REQUEST)

            try:
                case = CASES.objects.get(id=case_id)
            except CASES.DoesNotExist:
                return Response({"error": "Case not found."}, status=status.HTTP_404_NOT_FOUND)

            try:
                user = CustomUser.objects.get(username=investigator_id)
            except CustomUser.DoesNotExist:
                return Response({"error": "Investigator not found."}, status=status.HTTP_404_NOT_FOUND)

            assigned_cases = InvestigatorCaseAssignment.objects.filter(investigator_id=user, case_id=case)
            if not assigned_cases.exists():
                return Response({"error": "You are not assigned to this case."}, status=status.HTTP_403_FORBIDDEN)

            serializer = InvestigatorEvidenceSerializer(data=data)
            if serializer.is_valid():
                evidence = serializer.save()
                response_data = {
                    "message": "Investigator evidence created successfully.",
                    "evidence_id": str(evidence.id),
                }
                return Response(response_data, status=status.HTTP_201_CREATED)

            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class InvestigatorEvidenceListView(APIView):
    def get(self, request, case_id):
        auth_header = request.headers.get("Authorization")
        if not auth_header or not auth_header.startswith("Bearer "):
            return Response({"error": "Authorization token is missing or invalid."}, status=status.HTTP_401_UNAUTHORIZED)
        evidence = InvestigatorEvidence.objects.filter(case_id=case_id)
        serializer = InvestigatorEvidenceSerializer(evidence, many=True)
        return Response(serializer.data)

class EvidenceRequestView(APIView):
    def post(self, request):
        auth_header = request.headers.get("Authorization")
        if not auth_header or not auth_header.startswith("Bearer "):
            return Response({"error": "Authorization token is missing or invalid."}, status=status.HTTP_401_UNAUTHORIZED)
        
        data = request.data.copy()
        print("Received data:", data)  # Debugging line to check incoming data
        case_id = data.get("case_id")
        investigator_id = data.get("investigator_id")

        if not case_id or not investigator_id:
            return Response({"error": "case_id and investigator_id are required."}, status=status.HTTP_400_BAD_REQUEST)

        # Find the forensic user assigned to this case
        try:
            case = CASES.objects.get(id=case_id)
            forensic_user_id = None
            forensic_user = None  # Initialize forensic_user variable
            
            for uid in case.assigned_to:
                user = CustomUser.objects.get(id=uid)
                if user.role == "forensic":
                    forensic_user_id = str(user.id)
                    forensic_user = user  # Store the forensic user object
                    break
                    
            if not forensic_user_id:
                return Response({
                    "error": "No forensic user assigned to this case.",
                    "case_number": case.case_number,
                    "case_detail": case.case_detail
                }, status=status.HTTP_404_NOT_FOUND)

            data["forensic_user_id"] = forensic_user_id
            data["case_number"] = case.case_number
            data["case_detail"] = case.case_detail
            # Get investigator details
            try:
                investigator = CustomUser.objects.get(username=investigator_id)
            except CustomUser.DoesNotExist:
                investigator = CustomUser.objects.get(id=investigator_id)
            except:
                return Response({"error": "Investigator not found."}, status=status.HTTP_404_NOT_FOUND)
            
        except Exception as e:
            return Response({"error": f"Error finding forensic user: {e}"
                             ,"case_number": case.case_number
                             ,"case_detail": case.case_detail
                                }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        
        serializer = EvidenceRequestSerializer(data=data)
        if serializer.is_valid():
            # Save request
            evidence_request = serializer.save()
            
            # Send email notification to forensic user
            try:
                # Make sure forensic user has an email
                if forensic_user and forensic_user.email:
                    subject = f'Evidence Request for Case #{case_id}'
                    
                    # Build email message with case and investigator details
                    message = f'''
Dear {forensic_user.username},

An evidence request has been submitted for your attention:

Case Details:
- Case ID: {case_id}
- Case Number: {case.case_number}  # Added case number here
- Case Description: {case.case_detail}
- Location: {case.location}
- Date: {case.date}

Requesting Investigator:
- Name: {investigator.username}
- ID: {investigator_id}
- Department: {getattr(investigator, 'department', 'investigator')}
- Contact: {investigator.email}

This request requires your prompt attention. Please log in to EvidenceGuard to process this request.

Thank you,
EvidenceGuard System
                    '''
                    
                    # Send the email
                    send_mail(
                        subject=subject,
                        message=message,
                        from_email=settings.DEFAULT_FROM_EMAIL,
                        recipient_list=[forensic_user.email],
                        fail_silently=False
                    )
                    
                    logger.info(f"Evidence request email sent to {forensic_user.email} for case {case_id}")
                else:
                    logger.warning(f"Could not send email: Forensic user {forensic_user_id} has no email address")
                    
            except Exception as e:
                # Log the error but don't fail the request
                logger.error(f"Failed to send evidence request email: {str(e)}")
            
            return Response({
                "message": "Evidence request sent. Forensic team has been notified by email.",
                "request_id": str(evidence_request.id)
            }, status=status.HTTP_201_CREATED)
            
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def get(self, request, case_id=None):
        auth_header = request.headers.get("Authorization")
        if not auth_header or not auth_header.startswith("Bearer "):
            return Response({"error": "Authorization token is missing or invalid."}, status=status.HTTP_401_UNAUTHORIZED)
        
        # Apply filters based on query parameters
        filters = {}
        if case_id:
            filters["case_id"] = case_id
    
        # Allow filtering by investigator_id too
        investigator_id = request.query_params.get("investigator_id")
        if investigator_id:
            filters["investigator_id"] = investigator_id
        
        # Get all matching evidence requests
        requests = EvidenceRequest.objects.filter(**filters)
        
        # Manual serialization with enhanced data
        enhanced_data = []
        for req in requests:
            # Start with basic serialized data
            serializer = EvidenceRequestSerializer(req)
            item_data = serializer.data
            
            # Add case details
            try:
                case = CASES.objects.get(id=req.case_id)
                item_data['case'] = {
                    'id': str(case.id),
                    'case_number': case.case_number,
                    'case_detail': case.case_detail,
                    'date': case.date,
                    'location': case.location,
                    'city': getattr(case, 'city', ''),
                    'town': getattr(case, 'town', ''),
                    'police_station': getattr(case, 'police_station', '')
                }
            except CASES.DoesNotExist:
                item_data['case'] = {
                    'id': req.case_id,
                    'case_number': None,
                    'case_detail': 'Case not found'
                }
                
            # Add investigator details
            try:
                try:
                    investigator = CustomUser.objects.get(username=req.investigator_id)
                except CustomUser.DoesNotExist:
                    investigator = CustomUser.objects.get(id=req.investigator_id)
                    
                item_data['investigator'] = {
                    'id': str(investigator.id),
                    'username': investigator.username,
                    'email': investigator.email,
                    'cnic': getattr(investigator, 'cnic', ''),
                    'role': investigator.role
                }
            except Exception:
                item_data['investigator'] = {
                    'id': req.investigator_id,
                    'username': req.investigator_id
                }
                
            # Add forensic user details
            try:
                forensic_user = CustomUser.objects.get(id=req.forensic_user_id)
                item_data['forensic'] = {
                    'id': str(forensic_user.id),
                    'username': forensic_user.username,
                    'email': forensic_user.email,
                    'cnic': getattr(forensic_user, 'cnic', ''),
                    'role': forensic_user.role
                }
            except Exception:
                item_data['forensic'] = {
                    'id': req.forensic_user_id,
                    'username': 'Unknown'
                }
                
            enhanced_data.append(item_data)
            
        return Response(enhanced_data)

class AssignCasesToInvestigatorUsersView(APIView):
    def get(self, request):
        try:
            logger.info("Starting AssignCasesToInvestigatorUsersView")
            
            # Get investigator_id from query parameters
            investigator_id = request.GET.get('investigator_id')
            logger.info(f"Investigator ID requested: {investigator_id}")
            
            # Fetch all cases
            all_cases = CASES.objects.all()
            logger.info(f"Total cases found: {len(all_cases)}")

            # Prepare a dictionary to store investigator users and their assigned cases
            investigator_user_cases = {}

            # Get all case_ids with a pending request for each investigator
            pending_requests = EvidenceRequest.objects.filter(status="pending")
            pending_case_map = {}
            for req in pending_requests:
                pending_case_map.setdefault(req.investigator_id, set()).add(req.case_id)

            # Iterate through all cases
            for case_index, case in enumerate(all_cases):
                logger.info(f"Processing case {case_index + 1}/{len(all_cases)}: {case.id}")
                
                # Get the list of user IDs from the assigned_to field
                assigned_user_ids = case.assigned_to
                logger.info(f"Case {case.id} assigned_to field type: {type(assigned_user_ids)}")
                logger.info(f"Case {case.id} assigned_to raw value: {assigned_user_ids}")
                
                # Handle different data types for assigned_to field
                if isinstance(assigned_user_ids, str):
                    logger.info(f"Case {case.id}: assigned_to is string, attempting to parse JSON")
                    try:
                        # Try to parse JSON string
                        assigned_user_ids = json.loads(assigned_user_ids)
                        logger.info(f"Case {case.id}: Successfully parsed JSON: {assigned_user_ids}")
                    except json.JSONDecodeError as e:
                        logger.error(f"Case {case.id}: JSON decode error: {e}")
                        # If it's not JSON, treat as single ID
                        assigned_user_ids = [assigned_user_ids]
                        logger.info(f"Case {case.id}: Treating as single ID: {assigned_user_ids}")
                elif not isinstance(assigned_user_ids, (list, tuple)):
                    logger.info(f"Case {case.id}: assigned_to is neither string nor list, converting")
                    # If it's neither string nor list, convert to list
                    assigned_user_ids = [assigned_user_ids] if assigned_user_ids else []
                    logger.info(f"Case {case.id}: Converted to list: {assigned_user_ids}")

                # Ensure we have a list
                if not assigned_user_ids:
                    logger.warning(f"Case {case.id}: No assigned users, skipping")
                    continue

                logger.info(f"Case {case.id}: Processing {len(assigned_user_ids)} assigned users")

                # Iterate through each user ID
                for user_index, user_id in enumerate(assigned_user_ids):
                    logger.info(f"Case {case.id}: Processing user {user_index + 1}/{len(assigned_user_ids)}: {user_id}")
                    
                    try:
                        # Clean the user_id (remove quotes if present)
                        original_user_id = user_id
                        if isinstance(user_id, str):
                            user_id = user_id.strip().strip('"').strip("'")
                            if original_user_id != user_id:
                                logger.info(f"Case {case.id}: Cleaned user_id from '{original_user_id}' to '{user_id}'")
                        
                        # Skip empty IDs
                        if not user_id:
                            logger.warning(f"Case {case.id}: Empty user_id after cleaning, skipping")
                            continue
                            
                        # If specific investigator_id is requested, filter by it
                        if investigator_id and str(user_id) != str(investigator_id):
                            logger.info(f"Case {case.id}: Skipping user {user_id} (not matching requested investigator {investigator_id})")
                            continue
                            
                        logger.info(f"Case {case.id}: Attempting to fetch user with ID: {user_id}")
                        
                        # Fetch the user details from the CustomUser model
                        try:
                            user = CustomUser.objects.get(id=user_id)
                            logger.info(f"Case {case.id}: Successfully found user {user.username} with role {user.role}")
                        except CustomUser.DoesNotExist:
                            logger.error(f"Case {case.id}: User with ID {user_id} not found in database")
                            continue
                        except Exception as user_fetch_error:
                            logger.error(f"Case {case.id}: Error fetching user {user_id}: {str(user_fetch_error)}")
                            continue

                        # Check if the user's role is investigator
                        if user.role == "investigator":
                            logger.info(f"Case {case.id}: User {user.username} is an investigator, processing assignment")
                            
                            # Create or get the assignment in the InvestigatorCaseAssignment model
                            try:
                                assignment, created = InvestigatorCaseAssignment.objects.get_or_create(
                                    investigator_id=user,
                                    case_id=case,
                                    defaults={"assigned_by": "admin_user", "status": "active"}
                                )
                                if created:
                                    logger.info(f"Case {case.id}: Created new assignment for user {user.username}")
                                else:
                                    logger.info(f"Case {case.id}: Using existing assignment for user {user.username}")
                            except Exception as assignment_error:
                                logger.error(f"Case {case.id}: Error creating/getting assignment for user {user.username}: {str(assignment_error)}")
                                continue

                            # Add the case to the investigator user's account
                            user_key = str(user.id)
                            if user_key not in investigator_user_cases:
                                logger.info(f"Case {case.id}: Adding new investigator {user.username} to results")
                                investigator_user_cases[user_key] = {
                                    "user_details": {
                                        "id": str(user.id),
                                        "username": user.username,
                                        "email": user.email,
                                        "role": user.role,
                                    },
                                    "assigned_cases": [],
                                }
                            
                            case_data = {
                                "case_id": str(case.id),
                                "case_number": case.case_number,
                                "case_detail": case.case_detail,
                                "date": case.date,
                                "location": case.location,
                                "city": getattr(case, 'city', ''),
                                "town": getattr(case, 'town', ''),
                                "police_station": getattr(case, 'police_station', ''),
                                "status": assignment.status,
                                "assigned_at": assignment.assigned_date,
                                "assignment_id": str(assignment.id),
                            }
                            
                            investigator_user_cases[user_key]["assigned_cases"].append(case_data)
                            logger.info(f"Case {case.id}: Added case to investigator {user.username}")
                        else:
                            logger.info(f"Case {case.id}: User {user.username} has role {user.role}, not investigator - skipping")
                            
                    except Exception as e:
                        logger.error(f"Case {case.id}: Error processing user {user_id}: {str(e)}")
                        logger.error(f"Case {case.id}: Full error details: {type(e).__name__}: {str(e)}")
                        continue

            # If specific investigator_id was requested, return only that user's data
            if investigator_id:
                logger.info(f"Specific investigator requested: {investigator_id}")
                if investigator_id in investigator_user_cases:
                    logger.info(f"Found data for investigator {investigator_id}")
                    return Response(investigator_user_cases[investigator_id], status=status.HTTP_200_OK)
                else:
                    logger.warning(f"No data found for investigator {investigator_id}")
                    return Response({
                        "user_details": {"id": investigator_id},
                        "assigned_cases": []
                    }, status=status.HTTP_200_OK)

            # If no investigator users are found
            if not investigator_user_cases:
                logger.warning("No cases assigned to investigator users")
                return Response({"message": "No cases assigned to investigator users."}, status=status.HTTP_200_OK)

            logger.info(f"Returning data for {len(investigator_user_cases)} investigators")
            return Response(investigator_user_cases, status=status.HTTP_200_OK)
            
        except Exception as e:
            logger.error(f"Fatal error in AssignCasesToInvestigatorUsersView: {str(e)}")
            logger.error(f"Error type: {type(e).__name__}")
            import traceback
            logger.error(f"Full traceback: {traceback.format_exc()}")
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class EvidenceRequestStatusView(APIView):
    def get(self, request):
        case_id = request.query_params.get("case_id")
        investigator_id = request.query_params.get("investigator_id")
        if not case_id or not investigator_id:
            return Response({"error": "case_id and investigator_id are required."}, status=status.HTTP_400_BAD_REQUEST)
        exists = EvidenceRequest.objects.filter(
            case_id=case_id,
            investigator_id=investigator_id,
            status="pending"
        ).exists()
        return Response({"requested": 1 if exists else 0})

class ForensicSharedEvidenceView(APIView):
    def get(self, request):
        """Get all evidence shared by forensic users to the requesting investigator"""
        auth_header = request.headers.get("Authorization")
        if not auth_header or not auth_header.startswith("Bearer "):
            return Response({"error": "Authorization token is missing or invalid."}, status=status.HTTP_401_UNAUTHORIZED)
        
        # Get investigator ID from query param or token
        investigator_id = request.query_params.get("investigator_id")
        if not investigator_id:
            return Response({"error": "investigator_id is required."}, status=status.HTTP_400_BAD_REQUEST)
        
        # Optional case ID filter
        case_id = request.query_params.get("case_id")
        
        # Base query - get all shared evidence for this investigator
        query = {
            "investigator_id": investigator_id
        }
        
        # Add case filter if provided
        if case_id:
            query["case_id"] = case_id
        
        # Get shared evidence records
        from forensic.models import SharedForensicEvidence
        from forensic.serializers import ForensicEvidenceSerializer
        from caseadmin.models import CASES
        
        shared_records = SharedForensicEvidence.objects.filter(**query)
        
        # Get case numbers for all case IDs to avoid multiple database queries
        case_ids = set(record.case_id for record in shared_records)
        case_numbers = {}
        for c_id in case_ids:
            try:
                case = CASES.objects.get(id=c_id)
                # Use case_number or other field that contains the case name/number
                case_numbers[c_id] = {
                    'case_number': getattr(case, 'case_number', f"Case #{c_id}"),
                    'case_detail': getattr(case, 'case_detail', ''),
                    'date': getattr(case, 'date', None),
                    'location': getattr(case, 'location', '')
                }
            except CASES.DoesNotExist:
                case_numbers[c_id] = {'case_number': f"Case #{c_id}", 'case_detail': 'Case not found'}
        
        # Get the actual evidence objects
        evidence_list = []
        for record in shared_records:
            evidence = record.evidence
            # Add the shared_at date to each evidence
            evidence_data = ForensicEvidenceSerializer(evidence).data
            evidence_data['shared_at'] = record.shared_at
            evidence_data['case_id'] = record.case_id
            
            # Add case details from our lookup dictionary
            case_info = case_numbers.get(record.case_id, {})
            evidence_data['case_number'] = case_info.get('case_number', f"Case #{record.case_id}")
            evidence_data['case_detail'] = case_info.get('case_detail', '')
            evidence_data['case_date'] = case_info.get('date', '')
            evidence_data['case_location'] = case_info.get('location', '')
            
            evidence_list.append(evidence_data)
            
        return Response(evidence_list, status=status.HTTP_200_OK)

# Update the SendCaseToProsecutorView to use ProsecutorCaseRequest
class SendCaseToProsecutorView(APIView):
    def _find_best_prosecutor(self, case):
        """Find the best prosecutor based on availability and workload"""
        try:
            # Get all available prosecutors
            available_prosecutors = ProsecutorProfile.objects.filter(is_available=True)
            
            if not available_prosecutors.exists():
                return None
            
            # Calculate workload for each prosecutor
            prosecutor_workloads = []
            for prosecutor_profile in available_prosecutors:
                # Count pending cases for this prosecutor
                pending_cases = ProsecutorCaseRequest.objects.filter(
                    prosecutor_id=prosecutor_profile.user_id,
                    status__in=['pending', 'under_review']
                ).count()
                
                prosecutor_workloads.append({
                    'profile': prosecutor_profile,
                    'workload': pending_cases,
                    'user_id': prosecutor_profile.user_id
                })
            
            # Sort by workload (least busy first)
            prosecutor_workloads.sort(key=lambda x: x['workload'])
            
            # Return the prosecutor with least workload
            best_prosecutor = prosecutor_workloads[0]
            return CustomUser.objects.get(id=best_prosecutor['user_id'])
            
        except Exception as e:
            logger.error(f"Error finding best prosecutor: {str(e)}")
            return None

    def post(self, request):
        try:
            # Extract and validate token
            auth_header = request.headers.get("Authorization")
            if not auth_header or not auth_header.startswith("Bearer "):
                return Response({"error": "Authorization token is missing or invalid."}, status=status.HTTP_401_UNAUTHORIZED)

            token = auth_header.split(" ")[1]
            try:
                payload = jwt.decode(token, settings.JWT_SECRET, algorithms=["HS256"])
                user_id = payload.get("user_id")
                role = payload.get("role")
                if not user_id or role != "investigator":
                    return Response({"error": "Unauthorized access. Only investigators can send cases to prosecutor."}, status=status.HTTP_403_FORBIDDEN)

                investigator = CustomUser.objects.get(id=user_id)
            except (jwt.ExpiredSignatureError, jwt.InvalidTokenError, CustomUser.DoesNotExist):
                return Response({"error": "Invalid or expired token."}, status=status.HTTP_401_UNAUTHORIZED)

            # Extract request data
            data = request.data.copy()
            case_id = data.get("case_id")
            investigation_summary = data.get("investigation_summary")
            evidence_summary = data.get("evidence_summary")
            investigation_report = request.FILES.get("investigation_report")
            specific_prosecutor_id = data.get("prosecutor_id")  # Optional: specific prosecutor

            # Validate required fields
            if not case_id:
                return Response({"error": "case_id is required."}, status=status.HTTP_400_BAD_REQUEST)
            
            if not investigation_summary:
                return Response({"error": "investigation_summary is required."}, status=status.HTTP_400_BAD_REQUEST)

            # Verify case exists
            try:
                case = CASES.objects.get(id=case_id)
            except CASES.DoesNotExist:
                return Response({"error": "Case not found."}, status=status.HTTP_404_NOT_FOUND)

            # Verify investigator is assigned to this case
            try:
                assignment = InvestigatorCaseAssignment.objects.get(
                    investigator_id=investigator,
                    case_id=case
                )
            except InvestigatorCaseAssignment.DoesNotExist:
                return Response({"error": "You are not assigned to this case."}, status=status.HTTP_404_NOT_FOUND)

            # Check if case has already been sent to prosecutor
            existing_request = ProsecutorCaseRequest.objects.filter(
                case_id=str(case_id),
                investigator_id=str(investigator.id),
                status__in=['pending', 'accepted', 'sent_to_judge']
            ).first()

            if existing_request:
                return Response({
                    "error": "This case has already been sent to prosecutor.",
                    "existing_request_id": str(existing_request.id),
                    "status": existing_request.status
                }, status=status.HTTP_400_BAD_REQUEST)

            # Get all evidence collected for this case by this investigator
            case_evidence = InvestigatorEvidence.objects.filter(
                case_id=str(case_id),
                uploaded_by=investigator.username
            )

            # Auto-generate evidence summary if not provided
            if not evidence_summary and case_evidence.exists():
                evidence_list = []
                for evidence in case_evidence:
                    evidence_list.append(f"- {evidence.description}")
                evidence_summary = "\n".join(evidence_list)

            # Find prosecutor
            if specific_prosecutor_id:
                try:
                    assigned_prosecutor = CustomUser.objects.get(id=specific_prosecutor_id, role='prosecutor')
                    # Check if prosecutor profile exists and is available
                    prosecutor_profile = ProsecutorProfile.objects.get(user_id=specific_prosecutor_id)
                    if not prosecutor_profile.is_available:
                        return Response({"error": "Selected prosecutor is not available."}, status=status.HTTP_400_BAD_REQUEST)
                except (CustomUser.DoesNotExist, ProsecutorProfile.DoesNotExist):
                    return Response({"error": "Specified prosecutor not found or profile not available."}, status=status.HTTP_404_NOT_FOUND)
            else:
                # Auto-assign best prosecutor
                assigned_prosecutor = self._find_best_prosecutor(case)
                if not assigned_prosecutor:
                    return Response({
                        "error": "No available prosecutors found.",
                        "suggestion": "Please try again later or contact administrator."
                    }, status=status.HTTP_503_SERVICE_UNAVAILABLE)

            # Create prosecutor case request
            prosecutor_request = ProsecutorCaseRequest.objects.create(
                case_id=str(case_id),
                case_number=case.case_number,
                case_detail=case.case_detail,
                investigator_id=str(investigator.id),
                investigator_name=investigator.username,
                prosecutor_id=str(assigned_prosecutor.id),
                evidence_summary=evidence_summary or investigation_summary,
                investigation_report=investigation_report,
                status='pending'
            )

            # Update assignment status
            assignment.status = 'sent_to_prosecutor'
            assignment.save()

            # Send email notification to the assigned prosecutor
            try:
                if assigned_prosecutor.email:
                    subject = f'New Case for Review - Case #{case.case_number}'
                    
                    message = f'''
Dear Prosecutor {assigned_prosecutor.username},

A new case has been submitted for your review by Investigator {investigator.username}.

Case Details:
- Case ID: {case_id}
- Case Number: {case.case_number}
- Case Description: {case.case_detail}
- Location: {case.location}
- Date: {case.date}

Investigation Summary:
{investigation_summary}

Evidence Summary:
{evidence_summary or "See investigation summary above"}

Investigating Officer:
- Name: {investigator.username}
- ID: {investigator.id}
- Email: {investigator.email}

Request ID: {prosecutor_request.id}
Submitted At: {prosecutor_request.requested_at}

Please log in to EvidenceGuard to review this case and make your decision.

Thank you,
EvidenceGuard System
                    '''
                    
                    send_mail(
                        subject=subject,
                        message=message,
                        from_email=settings.DEFAULT_FROM_EMAIL,
                        recipient_list=[assigned_prosecutor.email],
                        fail_silently=False
                    )
                    
                    logger.info(f"Case assignment email sent to prosecutor {assigned_prosecutor.email} for case {case_id}")
                    
            except Exception as e:
                logger.error(f"Failed to send email to prosecutor {assigned_prosecutor.username}: {str(e)}")

            # Prepare response data
            response_data = {
                "message": "Case successfully sent to prosecutor for review.",
                "request_id": str(prosecutor_request.id),
                "assigned_prosecutor": {
                    "id": str(assigned_prosecutor.id),
                    "username": assigned_prosecutor.username,
                    "email": assigned_prosecutor.email
                },
                "case_id": str(case_id),
                "case_number": case.case_number,
                "status": prosecutor_request.status,
                "submitted_at": prosecutor_request.requested_at,
                "assignment_status": assignment.status
            }

            return Response(response_data, status=status.HTTP_201_CREATED)

        except Exception as e:
            logger.error(f"Error in SendCaseToProsecutorView: {str(e)}")
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class GetProsecutorRequestsView(APIView):
    """Get all prosecutor requests made by the investigator"""
    def get(self, request):
        try:
            # Extract and validate token
            auth_header = request.headers.get("Authorization")
            if not auth_header or not auth_header.startswith("Bearer "):
                return Response({"error": "Authorization token is missing or invalid."}, status=status.HTTP_401_UNAUTHORIZED)

            token = auth_header.split(" ")[1]
            try:
                payload = jwt.decode(token, settings.JWT_SECRET, algorithms=["HS256"])
                user_id = payload.get("user_id")
                role = payload.get("role")
                if not user_id or role != "investigator":
                    return Response({"error": "Unauthorized access."}, status=status.HTTP_403_FORBIDDEN)

                investigator = CustomUser.objects.get(id=user_id)
            except (jwt.ExpiredSignatureError, jwt.InvalidTokenError, CustomUser.DoesNotExist):
                return Response({"error": "Invalid or expired token."}, status=status.HTTP_401_UNAUTHORIZED)

            # Get filter parameters
            case_id = request.GET.get('case_id')
            status_filter = request.GET.get('status')

            # Build query filters
            filters = {'investigator_id': str(investigator.id)}
            if case_id:
                filters['case_id'] = case_id
            if status_filter:
                filters['status'] = status_filter

            # Get prosecutor requests
            requests = ProsecutorCaseRequest.objects.filter(**filters).order_by('-requested_at')

            # Serialize the requests with additional details
            request_data = []
            for req in requests:
                # Get prosecutor details if assigned
                prosecutor_info = None
                if req.prosecutor_id:
                    try:
                        prosecutor = CustomUser.objects.get(id=req.prosecutor_id)
                        prosecutor_info = {
                            'id': str(prosecutor.id),
                            'username': prosecutor.username,
                            'email': prosecutor.email,
                            'role': prosecutor.role
                        }
                    except CustomUser.DoesNotExist:
                        prosecutor_info = {'id': req.prosecutor_id, 'username': 'Unknown'}

                request_item = {
                    'id': str(req.id),
                    'case_id': req.case_id,
                    'case_number': req.case_number,
                    'case_detail': req.case_detail,
                    'evidence_summary': req.evidence_summary,
                    'investigation_report': req.investigation_report.url if req.investigation_report else None,
                    'status': req.status,
                    'prosecutor_comments': req.prosecutor_comments,
                    'rejection_reason': req.rejection_reason,
                    'improvement_suggestions': req.improvement_suggestions,
                    'prosecutor': prosecutor_info,
                    'requested_at': req.requested_at,
                    'reviewed_at': req.reviewed_at,
                    'updated_at': req.updated_at
                }
                
                request_data.append(request_item)

            return Response(request_data, status=status.HTTP_200_OK)

        except Exception as e:
            logger.error(f"Error in GetProsecutorRequestsView: {str(e)}")
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class GetAvailableProsecutorsView(APIView):
    """Get list of available prosecutors"""
    def get(self, request):
        try:
            # Extract and validate token
            auth_header = request.headers.get("Authorization")
            if not auth_header or not auth_header.startswith("Bearer "):
                return Response({"error": "Authorization token is missing or invalid."}, status=status.HTTP_401_UNAUTHORIZED)

            # Get all available prosecutor profiles
            prosecutor_profiles = ProsecutorProfile.objects.filter(is_available=True)
            
            prosecutors_info = []
            
            for profile in prosecutor_profiles:
                try:
                    # Get the user details
                    user = CustomUser.objects.get(id=profile.user_id, role='prosecutor')
                    
                    # Count current workload
                    pending_cases = ProsecutorCaseRequest.objects.filter(
                        prosecutor_id=profile.user_id,
                        status__in=['pending']
                    ).count()
                    
                    total_cases = ProsecutorCaseRequest.objects.filter(
                        prosecutor_id=profile.user_id
                    ).count()

                    prosecutor_info = {
                        "id": str(user.id),
                        "username": user.username,
                        "name": profile.name,
                        "email": profile.email,
                        "phone": profile.phone,
                        "license_number": profile.license_number,
                        "experience_years": profile.experience_years,
                        "specialization": profile.specialization,
                        "workload": {
                            "pending_cases": pending_cases,
                            "total_cases": total_cases
                        },
                        "is_available": profile.is_available
                    }
                    
                    prosecutors_info.append(prosecutor_info)
                    
                except CustomUser.DoesNotExist:
                    continue

            # Sort by workload (least busy first)
            prosecutors_info.sort(key=lambda x: x["workload"]["pending_cases"])

            response_data = {
                "total_prosecutors": len(prosecutors_info),
                "available_prosecutors": len([p for p in prosecutors_info if p["is_available"]]),
                "prosecutors": prosecutors_info
            }

            return Response(response_data, status=status.HTTP_200_OK)

        except Exception as e:
            logger.error(f"Error in GetAvailableProsecutorsView: {str(e)}")
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class CheckCaseProsecutorStatusView(APIView):
    """Check if a case has been sent to prosecutor and its status"""
    def get(self, request):
        try:
            # Extract and validate token
            auth_header = request.headers.get("Authorization")
            if not auth_header or not auth_header.startswith("Bearer "):
                return Response({"error": "Authorization token is missing or invalid."}, status=status.HTTP_401_UNAUTHORIZED)

            token = auth_header.split(" ")[1]
            try:
                payload = jwt.decode(token, settings.JWT_SECRET, algorithms=["HS256"])
                user_id = payload.get("user_id")
                role = payload.get("role")
                if not user_id or role != "investigator":
                    return Response({"error": "Unauthorized access."}, status=status.HTTP_403_FORBIDDEN)

                investigator = CustomUser.objects.get(id=user_id)
            except (jwt.ExpiredSignatureError, jwt.InvalidTokenError, CustomUser.DoesNotExist):
                return Response({"error": "Invalid or expired token."}, status=status.HTTP_401_UNAUTHORIZED)

            case_id = request.GET.get('case_id')
            if not case_id:
                return Response({"error": "case_id is required."}, status=status.HTTP_400_BAD_REQUEST)

            # Check if case exists in prosecutor requests
            prosecutor_request = ProsecutorCaseRequest.objects.filter(
                case_id=case_id,
                investigator_id=str(investigator.id)
            ).first()

            if prosecutor_request:
                # Get prosecutor details
                prosecutor_info = None
                if prosecutor_request.prosecutor_id:
                    try:
                        prosecutor = CustomUser.objects.get(id=prosecutor_request.prosecutor_id)
                        prosecutor_info = {
                            'id': str(prosecutor.id),
                            'username': prosecutor.username,
                            'email': prosecutor.email
                        }
                    except CustomUser.DoesNotExist:
                        prosecutor_info = {'id': prosecutor_request.prosecutor_id, 'username': 'Unknown'}

                response_data = {
                    "sent_to_prosecutor": True,
                    "request_id": str(prosecutor_request.id),
                    "status": prosecutor_request.status,
                    "prosecutor": prosecutor_info,
                    "submitted_at": prosecutor_request.requested_at,
                    "reviewed_at": prosecutor_request.reviewed_at,
                    "can_resend": prosecutor_request.status in ['rejected', 'need_improvement'],
                    "prosecutor_comments": prosecutor_request.prosecutor_comments,
                    "rejection_reason": prosecutor_request.rejection_reason,
                    "improvement_suggestions": prosecutor_request.improvement_suggestions
                }
            else:
                response_data = {
                    "sent_to_prosecutor": False,
                    "can_send": True
                }

            return Response(response_data, status=status.HTTP_200_OK)

        except Exception as e:
            logger.error(f"Error in CheckCaseProsecutorStatusView: {str(e)}")
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class AssignToProsecutorView(APIView):
    """API for assigning cases to prosecutor with automatic and manual selection options"""
    
    def get(self, request):
        """Get available prosecutors for manual selection"""
        try:
            # Extract and validate token
            auth_header = request.headers.get("Authorization")
            if not auth_header or not auth_header.startswith("Bearer "):
                return Response({"error": "Authorization token is missing or invalid."}, status=status.HTTP_401_UNAUTHORIZED)

            # Get case_id to filter prosecutors by location if needed
            case_id = request.GET.get('case_id')
            
            case_location = None
            if case_id:
                try:
                    case = CASES.objects.get(id=case_id)
                    case_location = {
                        'city': getattr(case, 'city', ''),
                        'town': getattr(case, 'town', ''),
                        'location': case.location
                    }
                except CASES.DoesNotExist:
                    pass

            # Get all prosecutors - UPDATE THIS LINE based on which role you want to use
            # Option 1: If you added 'prosecutor' to ROLE_CHOICES
            prosecutors = CustomUser.objects.filter(role='prosecutor')
            
            # Option 2: If you want to use 'casecreator' as prosecutors
            # prosecutors = CustomUser.objects.filter(role='casecreator')
            
            # Option 3: If you want to use multiple roles as prosecutors
            # prosecutors = CustomUser.objects.filter(role__in=['casecreator', 'usermanager'])

            prosecutors_list = []
            for prosecutor in prosecutors:
                try:
                    # Count current workload
                    pending_cases = ProsecutorCaseRequest.objects.filter(
                        prosecutor_id=str(prosecutor.id),
                        status__in=['pending']
                    ).count()
                    
                    total_cases = ProsecutorCaseRequest.objects.filter(
                        prosecutor_id=str(prosecutor.id)
                    ).count()

                    # Determine location match
                    location_match = "no_match"
                    if case_location and case_location['city'] and prosecutor.city:
                        if prosecutor.city.lower() == case_location['city'].lower():
                            # Check towns array instead of single town field
                            prosecutor_towns = prosecutor.towns or []
                            if case_location['town']:
                                case_town = case_location['town'].lower()
                                if any(town.lower() == case_town for town in prosecutor_towns):
                                    location_match = "exact"
                                else:
                                    location_match = "city_only"
                            else:
                                location_match = "city_only"

                    # Assume max 10 pending cases for availability
                    max_capacity = 10
                    is_available = pending_cases < max_capacity

                    prosecutor_info = {
                        "id": str(prosecutor.id),
                        "username": prosecutor.username,
                        "email": prosecutor.email,
                        "cnic": prosecutor.cnic,
                        "police_id": prosecutor.police_id,
                        "location": {
                            "city": prosecutor.city or '',
                            "towns": prosecutor.towns or [],
                            "police_station": prosecutor.police_station or ''
                        },
                        "workload": {
                            "pending_cases": pending_cases,
                            "total_cases": total_cases,
                            "max_capacity": max_capacity,
                            "percentage": round((pending_cases / max_capacity) * 100, 2)
                        },
                        "availability": {
                            "is_available": is_available,
                            "status": "available" if is_available else "at_capacity"
                        },
                        "location_match": location_match,
                        "role": prosecutor.role
                    }
                    
                    prosecutors_list.append(prosecutor_info)
                    
                except Exception as e:
                    logger.error(f"Error processing prosecutor {prosecutor.username}: {str(e)}")
                    continue

            # Sort prosecutors: exact match first, then city match, then by availability and workload
            prosecutors_list.sort(key=lambda x: (
                x["location_match"] != "exact",
                x["location_match"] != "city_only", 
                not x["availability"]["is_available"],
                x["workload"]["pending_cases"]
            ))

            response_data = {
                "case_location": case_location,
                "total_prosecutors": len(prosecutors_list),
                "available_prosecutors": len([p for p in prosecutors_list if p["availability"]["is_available"]]),
                "exact_matches": len([p for p in prosecutors_list if p["location_match"] == "exact"]),
                "city_matches": len([p for p in prosecutors_list if p["location_match"] == "city_only"]),
                "prosecutors": prosecutors_list,
                "auto_suggestion": prosecutors_list[0] if prosecutors_list else None
            }

            return Response(response_data, status=status.HTTP_200_OK)

        except Exception as e:
            logger.error(f"Error in AssignToProsecutorView GET: {str(e)}")
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def post(self, request):
        """Assign case to prosecutor - automatic or manual selection"""
        try:
            # Extract and validate token
            auth_header = request.headers.get("Authorization")
            if not auth_header or not auth_header.startswith("Bearer "):
                return Response({"error": "Authorization token is missing or invalid."}, status=status.HTTP_401_UNAUTHORIZED)

            token = auth_header.split(" ")[1]
            try:
                payload = jwt.decode(token, settings.JWT_SECRET, algorithms=["HS256"])
                user_id = payload.get("user_id")
                role = payload.get("role")
                if not user_id or role != "investigator":
                    return Response({"error": "Unauthorized access. Only investigators can assign cases to prosecutor."}, status=status.HTTP_403_FORBIDDEN)

                investigator = CustomUser.objects.get(id=user_id)
            except (jwt.ExpiredSignatureError, jwt.InvalidTokenError, CustomUser.DoesNotExist):
                return Response({"error": "Invalid or expired token."}, status=status.HTTP_401_UNAUTHORIZED)

            # Extract request data
            data = request.data.copy()
            case_id = data.get("case_id")
            assignment_type = data.get("assignment_type", "automatic")  # "automatic" or "manual"
            prosecutor_id = data.get("prosecutor_id")  # Required for manual assignment
            investigation_summary = data.get("investigation_summary")
            evidence_summary = data.get("evidence_summary")
            investigation_report = request.FILES.get("investigation_report")

            # Validate required fields
            if not case_id:
                return Response({"error": "case_id is required."}, status=status.HTTP_400_BAD_REQUEST)
            
            if not investigation_summary:
                return Response({"error": "investigation_summary is required."}, status=status.HTTP_400_BAD_REQUEST)

            if assignment_type == "manual" and not prosecutor_id:
                return Response({"error": "prosecutor_id is required for manual assignment."}, status=status.HTTP_400_BAD_REQUEST)

            # Verify case exists
            try:
                case = CASES.objects.get(id=case_id)
            except CASES.DoesNotExist:
                return Response({"error": "Case not found."}, status=status.HTTP_404_NOT_FOUND)

            # Verify investigator is assigned to this case
            try:
                assignment = InvestigatorCaseAssignment.objects.get(
                    investigator_id=investigator,
                    case_id=case
                )
            except InvestigatorCaseAssignment.DoesNotExist:
                return Response({"error": "You are not assigned to this case."}, status=status.HTTP_404_NOT_FOUND)

            # Check if case has already been sent to prosecutor
            existing_request = ProsecutorCaseRequest.objects.filter(
                case_id=str(case_id),
                investigator_id=str(investigator.id),
                status__in=['pending', 'accepted', 'sent_to_judge']
            ).first()

            if existing_request:
                return Response({
                    "error": "This case has already been sent to prosecutor.",
                    "existing_request_id": str(existing_request.id),
                    "status": existing_request.status
                }, status=status.HTTP_400_BAD_REQUEST)

            # Get all evidence collected for this case by this investigator
            case_evidence = InvestigatorEvidence.objects.filter(
                case_id=str(case_id),
                uploaded_by=investigator.username
            )

            # Auto-generate evidence summary if not provided
            if not evidence_summary and case_evidence.exists():
                evidence_list = []
                for evidence in case_evidence:
                    evidence_list.append(f"- {evidence.description}")
                evidence_summary = "\n".join(evidence_list)

            # Find prosecutor based on assignment type
            assigned_prosecutor = None
            assignment_method = ""
            
            if assignment_type == "manual":
                # Manual assignment - use specified prosecutor
                try:
                    # UPDATE THIS LINE based on which role you want to use
                    assigned_prosecutor = CustomUser.objects.get(id=prosecutor_id, role='prosecutor')
                    # OR use: assigned_prosecutor = CustomUser.objects.get(id=prosecutor_id, role='casecreator')
                    assignment_method = "manual_selection"
                except CustomUser.DoesNotExist:
                    return Response({"error": "Specified prosecutor not found."}, status=status.HTTP_404_NOT_FOUND)
                    
                # Check if prosecutor is available (not at capacity)
                pending_cases = ProsecutorCaseRequest.objects.filter(
                    prosecutor_id=str(assigned_prosecutor.id),
                    status__in=['pending']
                ).count()
                
                if pending_cases >= 10:  # Assume max 10 cases
                    return Response({
                        "error": "Selected prosecutor is at capacity.",
                        "current_workload": f"{pending_cases}/10 cases"
                    }, status=status.HTTP_400_BAD_REQUEST)
                    
            else:
                # Automatic assignment - find best prosecutor
                assignment_method = "automatic_selection"
                
                # Get all available prosecutors - UPDATE THIS LINE
                prosecutors = CustomUser.objects.filter(role='prosecutor')
                # OR use: prosecutors = CustomUser.objects.filter(role='casecreator')
                
                best_prosecutor = None
                best_score = float('inf')
                
                for prosecutor in prosecutors:
                    # Count current workload
                    pending_cases = ProsecutorCaseRequest.objects.filter(
                        prosecutor_id=str(prosecutor.id),
                        status__in=['pending']
                    ).count()
                    
                    # Skip if at capacity
                    if pending_cases >= 10:
                        continue
                    
                    # Calculate score (lower is better)
                    score = pending_cases
                    
                    # Location bonus - Updated for towns array
                    if getattr(case, 'city', '') and prosecutor.city:
                        if prosecutor.city.lower() == case.city.lower():
                            score -= 5  # City match bonus
                            if getattr(case, 'town', '') and prosecutor.towns:
                                case_town = case.town.lower()
                                if any(town.lower() == case_town for town in prosecutor.towns):
                                    score -= 5  # Town match bonus
                    
                    if score < best_score:
                        best_score = score
                        best_prosecutor = prosecutor
                
                assigned_prosecutor = best_prosecutor
                
                if not assigned_prosecutor:
                    return Response({
                        "error": "No available prosecutors found.",
                        "suggestion": "All prosecutors are at capacity. Please try again later."
                    }, status=status.HTTP_503_SERVICE_UNAVAILABLE)

            # Create prosecutor case request
            prosecutor_request = ProsecutorCaseRequest.objects.create(
                case_id=str(case_id),
                case_number=case.case_number,
                case_detail=case.case_detail,
                investigator_id=str(investigator.id),
                investigator_name=investigator.username,
                prosecutor_id=str(assigned_prosecutor.id),
                evidence_summary=evidence_summary or investigation_summary,
                investigation_report=investigation_report,
                status='pending'
            )

            # Update assignment status
            assignment.status = 'sent_to_prosecutor'
            assignment.save()

            # Send email notification to the assigned prosecutor
            try:
                if assigned_prosecutor.email:
                    subject = f'New Case Assignment - Case #{case.case_number}'
                    
                    prosecutor_towns_str = ', '.join(assigned_prosecutor.towns) if assigned_prosecutor.towns else 'N/A'
                    
                    message = f'''
Dear {assigned_prosecutor.role.title()} {assigned_prosecutor.username},

A new case has been assigned to you by Investigator {investigator.username}.

Assignment Method: {assignment_method.replace('_', ' ').title()}

Case Details:
- Case ID: {case_id}
- Case Number: {case.case_number}
- Case Description: {case.case_detail}
- Location: {case.location}
- Date: {case.date}

Your Coverage Area:
- City: {assigned_prosecutor.city}
- Towns: {prosecutor_towns_str}
- Police Station: {assigned_prosecutor.police_station}

Investigation Summary:
{investigation_summary}

Evidence Summary:
{evidence_summary or "See investigation summary above"}

Investigating Officer:
- Name: {investigator.username}
- Police ID: {investigator.police_id}
- Email: {investigator.email}

Request ID: {prosecutor_request.id}
Submitted At: {prosecutor_request.requested_at}

Please log in to EvidenceGuard to review this case.

Thank you,
EvidenceGuard System
                    '''
                    
                    send_mail(
                        subject=subject,
                        message=message,
                        from_email=settings.DEFAULT_FROM_EMAIL,
                        recipient_list=[assigned_prosecutor.email],
                        fail_silently=False
                    )
                    
                    logger.info(f"Case assignment email sent to prosecutor {assigned_prosecutor.email}")
                    
            except Exception as e:
                logger.error(f"Failed to send email: {str(e)}")

            # Get current workload after assignment
            current_workload = ProsecutorCaseRequest.objects.filter(
                prosecutor_id=str(assigned_prosecutor.id),
                status__in=['pending']
            ).count()

            # Prepare response data
            response_data = {
                "message": f"Case successfully assigned to {assigned_prosecutor.role} via {assignment_method.replace('_', ' ')}.",
                "request_id": str(prosecutor_request.id),
                "assignment_type": assignment_type,
                "assignment_method": assignment_method,
                "assigned_prosecutor": {
                    "id": str(assigned_prosecutor.id),
                    "username": assigned_prosecutor.username,
                    "email": assigned_prosecutor.email,
                    "role": assigned_prosecutor.role,
                    "police_id": assigned_prosecutor.police_id,
                    "location": {
                        "city": assigned_prosecutor.city or '',
                        "towns": assigned_prosecutor.towns or [],
                        "police_station": assigned_prosecutor.police_station or ''
                    },
                    "current_workload": f"{current_workload}/10 cases"
                },
                "case_details": {
                    "case_id": str(case_id),
                    "case_number": case.case_number,
                    "location": case.location,
                    "city": getattr(case, 'city', ''),
                    "town": getattr(case, 'town', '')
                },
                "status": prosecutor_request.status,
                "submitted_at": prosecutor_request.requested_at
            }

            return Response(response_data, status=status.HTTP_201_CREATED)

        except Exception as e:
            logger.error(f"Error in AssignToProsecutorView POST: {str(e)}")
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class ResubmitCaseView(APIView):
    """Handle resubmission of rejected or improvement-needed cases"""
    def post(self, request):
        try:
            # Extract and validate token
            auth_header = request.headers.get("Authorization")
            if not auth_header or not auth_header.startswith("Bearer "):
                return Response({"error": "Authorization token is missing or invalid."}, status=status.HTTP_401_UNAUTHORIZED)

            token = auth_header.split(" ")[1]
            try:
                payload = jwt.decode(token, settings.JWT_SECRET, algorithms=["HS256"])
                user_id = payload.get("user_id")
                role = payload.get("role")
                if not user_id or role != "investigator":
                    return Response({"error": "Unauthorized access. Only investigators can resubmit cases."}, status=status.HTTP_403_FORBIDDEN)

                investigator = CustomUser.objects.get(id=user_id)
            except (jwt.ExpiredSignatureError, jwt.InvalidTokenError, CustomUser.DoesNotExist):
                return Response({"error": "Invalid or expired token."}, status=status.HTTP_401_UNAUTHORIZED)

            # Extract request data
            data = request.data.copy()
            request_id = data.get("request_id")  # Original prosecutor request ID
            investigation_summary = data.get("investigation_summary")
            evidence_summary = data.get("evidence_summary")
            investigation_report = request.FILES.get("investigation_report")
            improvements_made = data.get("improvements_made")  # What improvements were made

            # Validate required fields
            if not request_id:
                return Response({"error": "request_id is required."}, status=status.HTTP_400_BAD_REQUEST)
            
            if not investigation_summary:
                return Response({"error": "investigation_summary is required."}, status=status.HTTP_400_BAD_REQUEST)

            # Get the original prosecutor request
            try:
                original_request = ProsecutorCaseRequest.objects.get(id=request_id)
            except ProsecutorCaseRequest.DoesNotExist:
                return Response({"error": "Original request not found."}, status=status.HTTP_404_NOT_FOUND)

            # Verify investigator owns this request
            if str(original_request.investigator_id) != str(investigator.id):
                return Response({"error": "You can only resubmit your own cases."}, status=status.HTTP_403_FORBIDDEN)

            # Verify request is in resubmittable status
            if original_request.status not in ['rejected', 'need_improvement']:
                return Response({
                    "error": f"Case cannot be resubmitted. Current status: {original_request.status}",
                    "allowed_statuses": ["rejected", "need_improvement"]
                }, status=status.HTTP_400_BAD_REQUEST)

            # Create new prosecutor case request (resubmission)
            new_request = ProsecutorCaseRequest.objects.create(
                case_id=original_request.case_id,
                case_number=original_request.case_number,
                case_detail=original_request.case_detail,
                investigator_id=str(investigator.id),
                investigator_name=investigator.username,
                prosecutor_id=original_request.prosecutor_id,  # Same prosecutor
                evidence_summary=evidence_summary or investigation_summary,
                investigation_report=investigation_report or original_request.investigation_report,
                status='pending'
            )

            # Update original request to show it was resubmitted
            original_request.status = 'resubmitted'
            original_request.save()

            # Update investigator case assignment status
            try:
                assignment = InvestigatorCaseAssignment.objects.get(
                    investigator_id=investigator,
                    case_id__id=original_request.case_id
                )
                assignment.status = 'resubmitted_to_prosecutor'
                assignment.save()
            except InvestigatorCaseAssignment.DoesNotExist:
                pass

            # Send email notification to prosecutor about resubmission
            try:
                prosecutor = CustomUser.objects.get(id=original_request.prosecutor_id)
                if prosecutor.email:
                    subject = f'Case Resubmitted - Case #{original_request.case_number}'
                    
                    message = f'''
Dear Prosecutor {prosecutor.username},

Investigator {investigator.username} has resubmitted a case for your review.

Original Request Details:
- Original Status: {original_request.status}
- Your Previous Comments: {original_request.prosecutor_comments or original_request.rejection_reason or original_request.improvement_suggestions}

Resubmission Details:
- Case Number: {original_request.case_number}
- Case ID: {original_request.case_id}
- Improvements Made: {improvements_made or "See updated investigation summary"}

Updated Investigation Summary:
{investigation_summary}

Updated Evidence Summary:
{evidence_summary or "See investigation summary above"}

New Request ID: {new_request.id}
Resubmitted At: {new_request.requested_at}

Please review the updated case materials and provide your decision.

Thank you,
EvidenceGuard System
                    '''
                    
                    send_mail(
                        subject=subject,
                        message=message,
                        from_email=settings.DEFAULT_FROM_EMAIL,
                        recipient_list=[prosecutor.email],
                        fail_silently=False
                    )
                    
                    logger.info(f"Case resubmission email sent to prosecutor {prosecutor.email}")
                    
            except Exception as e:
                logger.error(f"Failed to send resubmission email: {str(e)}")

            # Prepare response data
            response_data = {
                "message": "Case successfully resubmitted to prosecutor.",
                "new_request_id": str(new_request.id),
                "original_request_id": str(original_request.id),
                "case_number": original_request.case_number,
                "prosecutor_feedback": {
                    "previous_status": original_request.status,
                    "prosecutor_comments": original_request.prosecutor_comments,
                    "rejection_reason": original_request.rejection_reason,
                    "improvement_suggestions": original_request.improvement_suggestions
                },
                "resubmission_details": {
                    "improvements_made": improvements_made,
                    "new_status": new_request.status,
                    "resubmitted_at": new_request.requested_at
                }
            }

            return Response(response_data, status=status.HTTP_201_CREATED)

        except Exception as e:
            logger.error(f"Error in ResubmitCaseView: {str(e)}")
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class GetProsecutorFeedbackView(APIView):
    """Get prosecutor feedback for rejected/improvement needed cases"""
    def get(self, request):
        try:
            # Extract and validate token
            auth_header = request.headers.get("Authorization")
            if not auth_header or not auth_header.startswith("Bearer "):
                return Response({"error": "Authorization token is missing or invalid."}, status=status.HTTP_401_UNAUTHORIZED)

            token = auth_header.split(" ")[1]
            try:
                payload = jwt.decode(token, settings.JWT_SECRET, algorithms=["HS256"])
                user_id = payload.get("user_id")
                role = payload.get("role")
                if not user_id or role != "investigator":
                    return Response({"error": "Unauthorized access."}, status=status.HTTP_403_FORBIDDEN)

                investigator = CustomUser.objects.get(id=user_id)
            except (jwt.ExpiredSignatureError, jwt.InvalidTokenError, CustomUser.DoesNotExist):
                return Response({"error": "Invalid or expired token."}, status=status.HTTP_401_UNAUTHORIZED)

            # Get filter parameters
            case_id = request.GET.get('case_id')
            status_filter = request.GET.get('status', 'rejected,need_improvement')  # Default to feedback statuses

            # Build query filters
            filters = {
                'investigator_id': str(investigator.id),
                'status__in': status_filter.split(',')
            }
            
            if case_id:
                filters['case_id'] = case_id

            # Get requests with prosecutor feedback
            feedback_requests = ProsecutorCaseRequest.objects.filter(**filters).order_by('-reviewed_at')

            feedback_data = []
            for req in feedback_requests:
                # Get prosecutor details
                prosecutor_info = None
                if req.prosecutor_id:
                    try:
                        prosecutor = CustomUser.objects.get(id=req.prosecutor_id)
                        prosecutor_info = {
                            'id': str(prosecutor.id),
                            'username': prosecutor.username,
                            'email': prosecutor.email,
                            'role': prosecutor.role
                        }
                    except CustomUser.DoesNotExist:
                        prosecutor_info = {'id': req.prosecutor_id, 'username': 'Unknown'}

                # Get case details
                case_info = None
                try:
                    case = CASES.objects.get(id=req.case_id)
                    case_info = {
                        'id': str(case.id),
                        'case_number': case.case_number,
                        'case_detail': case.case_detail,
                        'location': case.location,
                        'date': case.date
                    }
                except CASES.DoesNotExist:
                    case_info = {'id': req.case_id, 'case_number': req.case_number}

                feedback_item = {
                    'request_id': str(req.id),
                    'case': case_info,
                    'prosecutor': prosecutor_info,
                    'status': req.status,
                    'feedback': {
                        'prosecutor_comments': req.prosecutor_comments,
                        'rejection_reason': req.rejection_reason,
                        'improvement_suggestions': req.improvement_suggestions
                    },
                    'original_submission': {
                        'investigation_summary': req.evidence_summary,
                        'submitted_at': req.requested_at,
                        'reviewed_at': req.reviewed_at
                    },
                    'can_resubmit': req.status in ['rejected', 'need_improvement'],
                    'actions_required': self._get_required_actions(req)
                }
                
                feedback_data.append(feedback_item)

            response_data = {
                "total_feedback": len(feedback_data),
                "rejected_cases": len([f for f in feedback_data if f['status'] == 'rejected']),
                "improvement_needed": len([f for f in feedback_data if f['status'] == 'need_improvement']),
                "feedback": feedback_data
            }

            return Response(response_data, status=status.HTTP_200_OK)

        except Exception as e:
            logger.error(f"Error in GetProsecutorFeedbackView: {str(e)}")
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def _get_required_actions(self, request):
        """Get suggested actions based on prosecutor feedback"""
        actions = []
        
        if request.status == 'rejected':
            actions.append("Review rejection reason carefully")
            actions.append("Gather additional evidence if needed")
            actions.append("Address all concerns mentioned by prosecutor")
            if request.rejection_reason:
                actions.append("Focus on: " + request.rejection_reason[:100] + "...")
                
        elif request.status == 'need_improvement':
            actions.append("Review improvement suggestions")
            actions.append("Update investigation summary")
            actions.append("Provide additional evidence or clarification")
            if request.improvement_suggestions:
                actions.append("Implement: " + request.improvement_suggestions[:100] + "...")
        
        return actions

# Add this to your investigator/views.py
class InvestigatorNotificationsView(APIView):
    """Get and manage investigator notifications"""
    
    def get(self, request, investigator_id):
        """Get notifications for investigator"""
        try:
            # Get notifications for this investigator or general notifications
            notifications = InvestigatorNotification.objects.filter(
                models.Q(investigator_id=investigator_id) | models.Q(investigator_id__isnull=True)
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
    
    def patch(self, request, investigator_id, notification_id):
        """Mark notification as read"""
        try:
            notification = InvestigatorNotification.objects.get(
                id=notification_id,
                investigator_id__in=[investigator_id, None]
            )
            notification.is_read = True
            notification.read_at = timezone.now()
            notification.save()
            
            return Response({'message': 'Notification marked as read'})
            
        except InvestigatorNotification.DoesNotExist:
            return Response({'error': 'Notification not found'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)