from django.shortcuts import render
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.utils import timezone
from django.http import JsonResponse
from .models import ProsecutorCaseRequest, JudgeCaseAssignment
from investigator.models import ProsecutorRequest, InvestigatorCaseAssignment, EvidenceRequest
from core.models import CustomUser
import json

class ProsecutorDashboardView(APIView):
    """Get pending cases for prosecutor review"""
    def get(self, request, prosecutor_id):
        try:
            # Get all pending cases assigned to this prosecutor
            pending_cases = ProsecutorCaseRequest.objects.filter(
                prosecutor_id=prosecutor_id,
                status='pending'
            )
            
            cases_data = []
            for case in pending_cases:
                cases_data.append({
                    'id': str(case.id),
                    'case_id': case.case_id,
                    'case_number': case.case_number,
                    'case_detail': case.case_detail,
                    'investigator_name': case.investigator_name,
                    'evidence_summary': case.evidence_summary,
                    'investigation_report': case.investigation_report.url if case.investigation_report else None,
                    'requested_at': case.requested_at.isoformat(),
                    'status': case.status
                })
            
            return Response({
                'pending_cases': cases_data,
                'total_pending': len(cases_data)
            })
            
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class ProsecutorCaseActionView(APIView):
    """Handle prosecutor actions: accept, reject, need_improvement"""
    def post(self, request):
        try:
            data = request.data
            case_id = data.get('case_id')
            action = data.get('action')  # accept, reject, need_improvement
            prosecutor_id = data.get('prosecutor_id')
            comments = data.get('comments', '')
            
            # Get the prosecutor case request
            prosecutor_case = ProsecutorCaseRequest.objects.get(id=case_id)
            
            # Update case based on action
            if action == 'accept':
                prosecutor_case.status = 'accepted'
                prosecutor_case.prosecutor_comments = comments
                prosecutor_case.reviewed_at = timezone.now()
                
                # Update investigator case assignment status
                investigator_case = InvestigatorCaseAssignment.objects.filter(
                    case_id__case_number=prosecutor_case.case_number
                ).first()
                if investigator_case:
                    investigator_case.status = 'accepted_by_prosecutor'
                    investigator_case.save()
                
                # Update prosecutor request status
                prosecutor_request = ProsecutorRequest.objects.filter(
                    case_number=prosecutor_case.case_number
                ).first()
                if prosecutor_request:
                    prosecutor_request.status = 'accepted'
                    prosecutor_request.prosecutor_id = prosecutor_id
                    prosecutor_request.prosecutor_comments = comments
                    prosecutor_request.reviewed_at = timezone.now()
                    prosecutor_request.save()
                
                message = "Case accepted successfully"
                
            elif action == 'reject':
                prosecutor_case.status = 'rejected'
                prosecutor_case.rejection_reason = comments
                prosecutor_case.reviewed_at = timezone.now()
                
                # Update investigator case assignment status
                investigator_case = InvestigatorCaseAssignment.objects.filter(
                    case_id__case_number=prosecutor_case.case_number
                ).first()
                if investigator_case:
                    investigator_case.status = 'rejected_by_prosecutor'
                    investigator_case.save()
                
                # Update prosecutor request status
                prosecutor_request = ProsecutorRequest.objects.filter(
                    case_number=prosecutor_case.case_number
                ).first()
                if prosecutor_request:
                    prosecutor_request.status = 'rejected'
                    prosecutor_request.prosecutor_id = prosecutor_id
                    prosecutor_request.prosecutor_comments = comments
                    prosecutor_request.reviewed_at = timezone.now()
                    prosecutor_request.save()
                
                # Update evidence request to show rejection
                evidence_requests = EvidenceRequest.objects.filter(
                    case_number=prosecutor_case.case_number
                )
                for evidence_req in evidence_requests:
                    evidence_req.status = 'rejected_by_prosecutor'
                    evidence_req.save()
                
                message = "Case rejected successfully"
                
            elif action == 'need_improvement':
                prosecutor_case.status = 'need_improvement'
                prosecutor_case.improvement_suggestions = comments
                prosecutor_case.reviewed_at = timezone.now()
                
                # Update investigator case assignment status
                investigator_case = InvestigatorCaseAssignment.objects.filter(
                    case_id__case_number=prosecutor_case.case_number
                ).first()
                if investigator_case:
                    investigator_case.status = 'needs_improvement'
                    investigator_case.save()
                
                # Update prosecutor request status
                prosecutor_request = ProsecutorRequest.objects.filter(
                    case_number=prosecutor_case.case_number
                ).first()
                if prosecutor_request:
                    prosecutor_request.status = 'need_improvement'
                    prosecutor_request.prosecutor_id = prosecutor_id
                    prosecutor_request.prosecutor_comments = comments
                    prosecutor_request.reviewed_at = timezone.now()
                    prosecutor_request.save()
                
                message = "Case sent back for improvement"
            
            else:
                return Response({'error': 'Invalid action'}, status=status.HTTP_400_BAD_REQUEST)
            
            prosecutor_case.save()
            
            return Response({
                'message': message,
                'case_status': prosecutor_case.status
            })
            
        except ProsecutorCaseRequest.DoesNotExist:
            return Response({'error': 'Case not found'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class SendToJudgeView(APIView):
    """Send accepted cases to judge"""
    def post(self, request):
        try:
            data = request.data
            case_id = data.get('case_id')
            prosecutor_id = data.get('prosecutor_id')
            judge_id = data.get('judge_id')
            prosecutor_notes = data.get('prosecutor_notes', '')
            priority = data.get('priority', 'medium')
            case_type = data.get('case_type', '')
            recommended_action = data.get('recommended_action', '')
            
            # Get the prosecutor case
            prosecutor_case = ProsecutorCaseRequest.objects.get(id=case_id)
            
            if prosecutor_case.status != 'accepted':
                return Response({
                    'error': 'Only accepted cases can be sent to judge'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            # Get prosecutor and judge details - FIXED: use username instead of name
            prosecutor = CustomUser.objects.get(id=prosecutor_id)
            judge = CustomUser.objects.get(id=judge_id) if judge_id else None
            
            # Create judge case assignment - FIXED: use username
            judge_case = JudgeCaseAssignment.objects.create(
                case_id=prosecutor_case.case_id,
                case_number=prosecutor_case.case_number,
                case_detail=prosecutor_case.case_detail,
                prosecutor_id=prosecutor_id,
                prosecutor_name=prosecutor.username,  # FIXED: was prosecutor.name
                judge_id=judge_id,
                judge_name=judge.username if judge else None,  # FIXED: was judge.name
                prosecution_case_file=prosecutor_case.investigation_report,
                priority=priority,
                case_type=case_type,
                prosecutor_notes=prosecutor_notes,
                recommended_action=recommended_action,
                status='assigned' if judge_id else 'pending_assignment'
            )
            
            # Update prosecutor case status
            prosecutor_case.status = 'sent_to_judge'
            prosecutor_case.judge_id = judge_id
            prosecutor_case.sent_to_judge_at = timezone.now()
            prosecutor_case.save()
            
            # Update prosecutor request status
            prosecutor_request = ProsecutorRequest.objects.filter(
                case_number=prosecutor_case.case_number
            ).first()
            if prosecutor_request:
                prosecutor_request.status = 'sent_to_judge'
                prosecutor_request.save()
            
            # Update investigator case assignment status to show sent to judge
            investigator_case = InvestigatorCaseAssignment.objects.filter(
                case_id__case_number=prosecutor_case.case_number
            ).first()
            if investigator_case:
                investigator_case.status = 'sent_to_judge'
                investigator_case.save()
            
            return Response({
                'message': 'Case sent to judge successfully',
                'judge_case_id': str(judge_case.id),
                'case_status': 'sent_to_judge'
            })
            
        except ProsecutorCaseRequest.DoesNotExist:
            return Response({'error': 'Case not found'}, status=status.HTTP_404_NOT_FOUND)
        except CustomUser.DoesNotExist:
            return Response({'error': 'User not found'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            # Add detailed error logging
            import traceback
            print(f"Error in SendToJudgeView: {str(e)}")
            print(f"Traceback: {traceback.format_exc()}")
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class ProsecutorCaseStatusView(APIView):
    """Get case status and history"""
    def get(self, request, prosecutor_id):
        try:
            # Get all cases for this prosecutor
            all_cases = ProsecutorCaseRequest.objects.filter(prosecutor_id=prosecutor_id)
            
            cases_by_status = {
                'pending': [],
                'accepted': [],
                'rejected': [],
                'need_improvement': [],
                'sent_to_judge': []
            }
            
            for case in all_cases:
                case_data = {
                    'id': str(case.id),
                    'case_number': case.case_number,
                    'case_detail': case.case_detail,
                    'investigator_name': case.investigator_name,
                    'status': case.status,
                    'requested_at': case.requested_at.isoformat(),
                    'reviewed_at': case.reviewed_at.isoformat() if case.reviewed_at else None,
                    'prosecutor_comments': case.prosecutor_comments,
                    'rejection_reason': case.rejection_reason,
                    'improvement_suggestions': case.improvement_suggestions
                }
                
                if case.status in cases_by_status:
                    cases_by_status[case.status].append(case_data)
            
            return Response(cases_by_status)
            
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class AvailableJudgesView(APIView):
    """Get list of available judges"""
    def get(self, request):
        try:
            judges = CustomUser.objects.filter(role='judge')
            judges_data = []
            
            for judge in judges:
                judges_data.append({
                    'id': str(judge.id),
                    'name': judge.username,
                    'email': judge.email,
                    'specialization': getattr(judge, 'specialization', ''),
                })
            
            return Response({'judges': judges_data})
            
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class CreateProsecutorCaseView(APIView):
    """Create prosecutor case from investigator request"""
    def post(self, request):
        try:
            data = request.data
            prosecutor_request_id = data.get('prosecutor_request_id')
            prosecutor_id = data.get('prosecutor_id')
            
            # Get the prosecutor request from investigator
            prosecutor_request = ProsecutorRequest.objects.get(id=prosecutor_request_id)
            
            # Get investigator details
            investigator = CustomUser.objects.get(id=prosecutor_request.investigator_id)
            
            # Create prosecutor case request
            prosecutor_case = ProsecutorCaseRequest.objects.create(
                case_id=prosecutor_request.case_id,
                case_number=prosecutor_request.case_number,
                case_detail=prosecutor_request.case_assignment.case_id.case_detail,
                investigator_id=prosecutor_request.investigator_id,
                investigator_name=investigator.name,
                prosecutor_id=prosecutor_id,
                evidence_summary=prosecutor_request.evidence_collected,
                investigation_report=prosecutor_request.investigation_report,
                status='pending'
            )
            
            return Response({
                'message': 'Prosecutor case created successfully',
                'case_id': str(prosecutor_case.id)
            })
            
        except ProsecutorRequest.DoesNotExist:
            return Response({'error': 'Prosecutor request not found'}, status=status.HTTP_404_NOT_FOUND)
        except CustomUser.DoesNotExist:
            return Response({'error': 'Investigator not found'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class PendingProsecutorRequestsView(APIView):
    """Get all pending requests from investigators"""
    def get(self, request):
        try:
            # Get all pending prosecutor requests from investigators
            pending_requests = ProsecutorRequest.objects.filter(status='pending')
            
            requests_data = []
            for req in pending_requests:
                investigator = CustomUser.objects.get(id=req.investigator_id)
                
                requests_data.append({
                    'id': str(req.id),
                    'case_id': req.case_id,
                    'case_number': req.case_number,
                    'investigator_id': req.investigator_id,
                    'investigator_name': investigator.name,
                    'investigation_summary': req.investigation_summary,
                    'evidence_collected': req.evidence_collected,
                    'investigation_report': req.investigation_report.url if req.investigation_report else None,
                    'requested_at': req.requested_at.isoformat(),
                    'status': req.status
                })
            
            return Response({
                'pending_requests': requests_data,
                'total_pending': len(requests_data)
            })
            
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

# Add this to your prosecutor/views.py
from .models import ProsecutorNotification
class ProsecutorNotificationsView(APIView):
    """Get and manage prosecutor notifications"""
    
    def get(self, request, prosecutor_id):
        """Get notifications for prosecutor"""
        try:
            # Get notifications for this prosecutor or general notifications
            notifications = ProsecutorNotification.objects.filter(
                models.Q(prosecutor_id=prosecutor_id) | models.Q(prosecutor_id__isnull=True)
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
    
    def patch(self, request, prosecutor_id, notification_id):
        """Mark notification as read"""
        try:
            notification = ProsecutorNotification.objects.get(
                id=notification_id,
                prosecutor_id__in=[prosecutor_id, None]
            )
            notification.is_read = True
            notification.read_at = timezone.now()
            notification.save()
            
            return Response({'message': 'Notification marked as read'})
            
        except ProsecutorNotification.DoesNotExist:
            return Response({'error': 'Notification not found'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)