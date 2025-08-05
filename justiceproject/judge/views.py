from django.shortcuts import render
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.utils import timezone
from django.db.models import Q, Count
from prosecutor.models import JudgeCaseAssignment  # Import from prosecutor app
from .models import (
    JudgeProfile, JudgeCaseUpdate, CaseEvidence, 
    JudgeNotification, CaseReportRequest, JudgeWorkSchedule
)
from core.models import CustomUser
import json

class JudgeDashboardView(APIView):
    """Get judge dashboard data"""
    def get(self, request, judge_id):
        try:
            # Get assigned cases from prosecutor app
            assigned_cases = JudgeCaseAssignment.objects.filter(judge_id=judge_id)
            
            # Get dashboard statistics
            stats = {
                'total_cases': assigned_cases.count(),
                'pending_cases': assigned_cases.filter(status='pending_assignment').count(),
                'under_review': assigned_cases.filter(status='under_review').count(),
                'completed_cases': assigned_cases.filter(status='completed').count(),
            }
            
            # Get recent cases (last 5)
            recent_cases = []
            for case in assigned_cases.order_by('-sent_to_judge_at')[:5]:
                recent_cases.append({
                    'id': str(case.id),
                    'case_number': case.case_number,
                    'case_detail': case.case_detail,
                    'prosecutor_name': case.prosecutor_name,
                    'status': case.status,
                    'priority': case.priority,
                    'assigned_at': case.sent_to_judge_at.isoformat() if case.sent_to_judge_at else None,
                })
            
            # Get unread notifications
            notifications = JudgeNotification.objects.filter(
                judge_id=judge_id, 
                is_read=False
            ).order_by('-created_at')[:5]
            
            notifications_data = []
            for notification in notifications:
                notifications_data.append({
                    'id': str(notification.id),
                    'title': notification.title,
                    'message': notification.message,
                    'type': notification.notification_type,
                    'priority': notification.priority,
                    'created_at': notification.created_at.isoformat(),
                })
            
            return Response({
                'stats': stats,
                'recent_cases': recent_cases,
                'notifications': notifications_data,
                'notification_count': notifications.count()
            })
            
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class JudgeAllCasesView(APIView):
    """Get all cases assigned to judge"""
    def get(self, request, judge_id):
        try:
            filter_status = request.GET.get('status', 'all')
            
            # Get cases from prosecutor app
            cases_query = JudgeCaseAssignment.objects.filter(judge_id=judge_id)
            
            if filter_status != 'all':
                cases_query = cases_query.filter(status=filter_status)
            
            cases_data = []
            for case in cases_query.order_by('-sent_to_judge_at'):
                # Get judge's updates for this case
                judge_update = JudgeCaseUpdate.objects.filter(
                    case_number=case.case_number,
                    judge_id=judge_id
                ).first()
                
                cases_data.append({
                    'id': str(case.id),
                    'case_id': case.case_id,
                    'case_number': case.case_number,
                    'case_detail': case.case_detail,
                    'prosecutor_name': case.prosecutor_name,
                    'prosecutor_notes': case.prosecutor_notes,
                    'status': case.status,
                    'priority': case.priority,
                    'case_type': case.case_type,
                    'recommended_action': case.recommended_action,
                    'sent_to_judge_at': case.sent_to_judge_at.isoformat() if case.sent_to_judge_at else None,
                    'prosecution_case_file': case.prosecution_case_file.url if case.prosecution_case_file else None,
                    'evidence_documents': case.evidence_documents,
                    # Judge's updates
                    'judge_remarks': judge_update.judge_remarks if judge_update else None,
                    'judge_decision': judge_update.judge_decision if judge_update else 'pending',
                    'hearing_date': judge_update.hearing_date.isoformat() if judge_update and judge_update.hearing_date else None,
                    'hearing_location': judge_update.hearing_location if judge_update else None,
                    'verdict': judge_update.verdict if judge_update else None,
                })
            
            return Response({
                'cases': cases_data,
                'total_cases': len(cases_data)
            })
            
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class JudgeCaseReviewView(APIView):
    """Review and update case"""
    def post(self, request):
        try:
            data = request.data
            case_id = data.get('case_id')
            judge_id = data.get('judge_id')
            
            # Validate required fields
            if not case_id:
                return Response({'error': 'case_id is required'}, status=status.HTTP_400_BAD_REQUEST)
            if not judge_id:
                return Response({'error': 'judge_id is required'}, status=status.HTTP_400_BAD_REQUEST)
            
            # Get the case from prosecutor app and verify it's assigned to this judge
            try:
                case = JudgeCaseAssignment.objects.get(id=case_id, judge_id=judge_id)
            except JudgeCaseAssignment.DoesNotExist:
                return Response({
                    'error': 'Case not found or not assigned to this judge'
                }, status=status.HTTP_404_NOT_FOUND)
            
            # Update case status in prosecutor app
            if data.get('status'):
                case.status = data.get('status')
                case.updated_at = timezone.now()
                case.save()
            
            # Create or update judge's case update
            judge_update, created = JudgeCaseUpdate.objects.get_or_create(
                case_number=case.case_number,
                judge_id=judge_id,
                defaults={
                    'case_id': case.case_id,
                    'status': data.get('status', 'under_review'),
                }
            )
            
            # Update judge's specific fields only if they are provided
            if data.get('judge_remarks'):
                judge_update.judge_remarks = data.get('judge_remarks')
            if data.get('judge_decision'):
                judge_update.judge_decision = data.get('judge_decision')
            if data.get('hearing_date'):
                judge_update.hearing_date = data.get('hearing_date')
            if data.get('hearing_location'):
                judge_update.hearing_location = data.get('hearing_location')
            if data.get('verdict'):
                judge_update.verdict = data.get('verdict')
            if data.get('final_decision'):
                judge_update.final_decision = data.get('final_decision')
            
            judge_update.updated_at = timezone.now()
            judge_update.save()
            
            return Response({
                'message': 'Case updated successfully',
                'case_status': case.status,
                'judge_decision': judge_update.judge_decision,
                'case_id': str(case.id),
                'updated_at': judge_update.updated_at.isoformat()
            })
            
        except Exception as e:
            import traceback
            print(f"Error in JudgeCaseReviewView: {str(e)}")
            print(f"Traceback: {traceback.format_exc()}")
            print(f"Request data: {request.data}")  # Debug log
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class JudgeProfileView(APIView):
    """Manage judge profile"""
    def get(self, request, judge_id):
        try:
            # Get judge profile
            profile, created = JudgeProfile.objects.get_or_create(
                judge_id=judge_id,
                defaults={
                    'specialization': '',
                    'experience_years': 0,
                    'court_location': '',
                }
            )
            
            # Get user details
            user = CustomUser.objects.get(id=judge_id)
            
            profile_data = {
                'id': str(profile.id),
                'judge_id': profile.judge_id,
                'name': user.username,  # FIXED: changed from user.name to user.username
                'email': user.email,
                'specialization': profile.specialization,
                'experience_years': profile.experience_years,
                'court_location': profile.court_location,
                'contact_number': profile.contact_number,
                'email_notifications': profile.email_notifications,
                'sms_notifications': profile.sms_notifications,
                'case_load_limit': profile.case_load_limit,
                'bio': profile.bio,
                'profile_picture': profile.profile_picture.url if profile.profile_picture else None,
            }
            
            return Response(profile_data)
            
        except CustomUser.DoesNotExist:
            return Response({'error': 'Judge not found'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    def put(self, request, judge_id):
        try:
            profile, created = JudgeProfile.objects.get_or_create(judge_id=judge_id)
            data = request.data
            
            # Update profile fields
            for field in ['specialization', 'experience_years', 'court_location', 
                         'contact_number', 'email_notifications', 'sms_notifications',
                         'case_load_limit', 'bio']:
                if field in data:
                    setattr(profile, field, data[field])
            
            profile.save()
            
            return Response({'message': 'Profile updated successfully'})
            
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class JudgeNotificationsView(APIView):
    """Manage judge notifications"""
    def get(self, request, judge_id):
        try:
            notifications = JudgeNotification.objects.filter(judge_id=judge_id)
            
            notifications_data = []
            for notification in notifications:
                notifications_data.append({
                    'id': str(notification.id),
                    'title': notification.title,
                    'message': notification.message,
                    'type': notification.notification_type,
                    'priority': notification.priority,
                    'is_read': notification.is_read,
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
    
    def patch(self, request, judge_id, notification_id):
        """Mark notification as read"""
        try:
            notification = JudgeNotification.objects.get(
                id=notification_id, 
                judge_id=judge_id
            )
            notification.is_read = True
            notification.read_at = timezone.now()
            notification.save()
            
            return Response({'message': 'Notification marked as read'})
            
        except JudgeNotification.DoesNotExist:
            return Response({'error': 'Notification not found'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

# Fix the CaseReportRequestView POST method in judge/views.py
class CaseReportRequestView(APIView):
    """Request case reports from different departments"""
    
    def get(self, request, judge_id=None):
        """Get report requests for judge"""
        try:
            if judge_id:
                # Get report requests for specific judge
                report_requests = CaseReportRequest.objects.filter(judge_id=judge_id)
            else:
                # Get all report requests
                report_requests = CaseReportRequest.objects.all()
            
            requests_data = []
            for request in report_requests.order_by('-requested_at'):
                requests_data.append({
                    'id': str(request.id),
                    'case_number': request.case_number,
                    'report_type': request.report_type,
                    'requested_from': request.requested_from,
                    'requested_from_name': request.requested_from_name,
                    'request_details': request.request_details,
                    'request_reason': request.request_reason,
                    'urgency': request.urgency,
                    'status': request.status,
                    'requested_at': request.requested_at.isoformat(),
                    'due_date': request.due_date.isoformat() if request.due_date else None,
                    'completed_at': request.completed_at.isoformat() if request.completed_at else None,
                    'report_file': request.report_file.url if request.report_file else None,
                    'response_notes': request.response_notes,
                })
            
            return Response({
                'report_requests': requests_data,
                'total_requests': len(requests_data)
            })
            
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    def post(self, request):
        """Create new report request"""
        try:
            data = request.data
            case_id = data.get('case_id')
            judge_id = data.get('judge_id')
            
            # Validate required fields
            required_fields = ['case_id', 'judge_id', 'report_type', 'requested_from', 'request_details']
            for field in required_fields:
                if not data.get(field):
                    return Response({
                        'error': f'{field} is required'
                    }, status=status.HTTP_400_BAD_REQUEST)
            
            # Get case details from prosecutor app
            try:
                case = JudgeCaseAssignment.objects.get(id=case_id, judge_id=judge_id)
            except JudgeCaseAssignment.DoesNotExist:
                return Response({
                    'error': 'Case not found or not assigned to this judge'
                }, status=status.HTTP_404_NOT_FOUND)
            
            # Get judge details
            try:
                judge = CustomUser.objects.get(id=judge_id)
                judge_name = judge.username  # Get judge name for notifications
            except CustomUser.DoesNotExist:
                return Response({
                    'error': 'Judge not found'
                }, status=status.HTTP_404_NOT_FOUND)
            
            # Parse deadline if provided
            due_date = None
            if data.get('deadline'):
                try:
                    from datetime import datetime
                    due_date = datetime.fromisoformat(data.get('deadline').replace('T', ' '))
                except ValueError:
                    return Response({
                        'error': 'Invalid deadline format. Use YYYY-MM-DDTHH:MM'
                    }, status=status.HTTP_400_BAD_REQUEST)
            
            # Create report request - FIXED: match your model fields exactly
            report_request = CaseReportRequest.objects.create(
                case_id=case.case_id,
                case_number=case.case_number,
                judge_id=judge_id,
                # Note: removed judge_name as it's not in your model
                report_type=data.get('report_type'),
                requested_from=data.get('requested_from'),
                requested_from_name=data.get('requested_from', '').title(),  # Fallback name
                request_details=data.get('request_details'),
                request_reason=data.get('request_details'),  # Same as request_details for now
                urgency=data.get('urgency', 'medium'),
                due_date=due_date,  # Use due_date instead of deadline
                status='requested'  # Use 'requested' as per your model choices
            )
            
            # Create notification for the requested department
            self.create_notification_for_department(
                department=data.get('requested_from'),
                case_number=case.case_number,
                judge_name=judge_name,  # Use the judge_name variable
                report_type=data.get('report_type'),
                request_details=data.get('request_details'),
                urgency=data.get('urgency', 'medium')
            )
            
            return Response({
                'message': 'Report request submitted successfully',
                'request_id': str(report_request.id),
                'case_number': case.case_number,
                'status': 'requested'
            })
            
        except Exception as e:
            import traceback
            print(f"Error in CaseReportRequestView POST: {str(e)}")
            print(f"Traceback: {traceback.format_exc()}")
            print(f"Request data: {request.data}")
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    def create_notification_for_department(self, department, case_number, judge_name, report_type, request_details, urgency):
        """Create notifications for the requested department"""
        try:
            if department == 'prosecutor':
                # Create notification for prosecutors
                from prosecutor.models import ProsecutorNotification
                ProsecutorNotification.objects.create(
                    prosecutor_id=None,  # Will be picked up by all prosecutors
                    title=f"Report Request from Judge - Case #{case_number}",
                    message=f"Judge {judge_name} has requested a {report_type} report: {request_details[:100]}...",
                    notification_type='judge_report_request',
                    related_case_id=case_number,
                    priority=urgency
                )
                
            elif department == 'investigator':
                # Create notification for investigators
                from investigator.models import InvestigatorNotification
                InvestigatorNotification.objects.create(
                    investigator_id=None,  # Will be picked up by relevant investigators
                    title=f"Report Request from Judge - Case #{case_number}",
                    message=f"Judge {judge_name} has requested a {report_type} report: {request_details[:100]}...",
                    notification_type='judge_report_request',
                    related_case_id=case_number,
                    priority=urgency
                )
                
            elif department == 'forensic':
                # Create notification for forensic team
                try:
                    from forensic.models import ForensicNotification
                    ForensicNotification.objects.create(
                        forensic_id=None,  # Will be picked up by forensic team
                        title=f"Report Request from Judge - Case #{case_number}",
                        message=f"Judge {judge_name} has requested a {report_type} report: {request_details[:100]}...",
                        notification_type='judge_report_request',
                        related_case_id=case_number,
                        priority=urgency
                    )
                except ImportError:
                    print("ForensicNotification model not found")
                
        except Exception as e:
            print(f"Error creating notification for {department}: {str(e)}")
            # Don't fail the main request if notification creation fails
            pass

class JudgeRemarksHistoryView(APIView):
    """Get all remarks history for judge cases"""
    def get(self, request, judge_id):
        try:
            case_number = request.GET.get('case_number')  # Optional filter by case
            
            # Get all judge updates with remarks
            judge_updates = JudgeCaseUpdate.objects.filter(judge_id=judge_id)
            
            # Filter by case if specified
            if case_number:
                judge_updates = judge_updates.filter(case_number=case_number)
            
            # Only get entries that have remarks or decisions
            judge_updates = judge_updates.exclude(
                judge_remarks__isnull=True, 
                judge_remarks__exact='',
                verdict__isnull=True,
                verdict__exact=''
            )
            
            remarks_data = []
            for update in judge_updates.order_by('-updated_at'):
                # Get case details from prosecutor app
                try:
                    case = JudgeCaseAssignment.objects.get(case_number=update.case_number)
                    case_detail = case.case_detail
                    prosecutor_name = case.prosecutor_name
                    case_status = case.status
                except JudgeCaseAssignment.DoesNotExist:
                    case_detail = "Case details not available"
                    prosecutor_name = "Unknown"
                    case_status = "unknown"
                
                remarks_data.append({
                    'id': str(update.id),
                    'case_id': update.case_id,
                    'case_number': update.case_number,
                    'case_detail': case_detail,
                    'prosecutor_name': prosecutor_name,
                    'case_status': case_status,
                    
                    # Judge's remarks and decisions
                    'judge_remarks': update.judge_remarks,
                    'judge_decision': update.judge_decision,
                    'status': update.status,
                    'priority_level': update.priority_level,
                    'verdict': update.verdict,
                    'final_decision': update.final_decision,
                    
                    # Hearing information
                    'hearing_date': update.hearing_date.isoformat() if update.hearing_date else None,
                    'hearing_location': update.hearing_location,
                    'hearing_notes': update.hearing_notes,
                    
                    # Timestamps
                    'created_at': update.created_at.isoformat(),
                    'updated_at': update.updated_at.isoformat(),
                })
            
            # Group by case for better organization
            cases_with_remarks = {}
            for remark in remarks_data:
                case_num = remark['case_number']
                if case_num not in cases_with_remarks:
                    cases_with_remarks[case_num] = {
                        'case_number': case_num,
                        'case_detail': remark['case_detail'],
                        'prosecutor_name': remark['prosecutor_name'],
                        'case_status': remark['case_status'],
                        'remarks_history': []
                    }
                cases_with_remarks[case_num]['remarks_history'].append(remark)
            
            return Response({
                'remarks_by_case': list(cases_with_remarks.values()),
                'all_remarks': remarks_data,
                'total_remarks': len(remarks_data),
                'total_cases_with_remarks': len(cases_with_remarks)
            })
            
        except Exception as e:
            import traceback
            print(f"Error in JudgeRemarksHistoryView: {str(e)}")
            print(f"Traceback: {traceback.format_exc()}")
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class JudgeAllCommunicationsView(APIView):
    """Get all communications (remarks + report requests + notifications)"""
    def get(self, request, judge_id):
        try:
            case_number = request.GET.get('case_number')
            
            communications = []
            
            # 1. Get all judge remarks/updates
            judge_updates = JudgeCaseUpdate.objects.filter(judge_id=judge_id)
            if case_number:
                judge_updates = judge_updates.filter(case_number=case_number)
            
            for update in judge_updates:
                if update.judge_remarks or update.verdict:
                    communications.append({
                        'type': 'remark',
                        'id': str(update.id),
                        'case_number': update.case_number,
                        'content': update.judge_remarks or update.verdict,
                        'status': update.status,
                        'decision': update.judge_decision,
                        'timestamp': update.updated_at.isoformat(),
                        'details': {
                            'hearing_date': update.hearing_date.isoformat() if update.hearing_date else None,
                            'hearing_location': update.hearing_location,
                            'priority': update.priority_level
                        }
                    })
            
            # 2. Get all report requests sent to others
            report_requests = CaseReportRequest.objects.filter(judge_id=judge_id)
            if case_number:
                report_requests = report_requests.filter(case_number=case_number)
            
            for request in report_requests:
                communications.append({
                    'type': 'report_request',
                    'id': str(request.id),
                    'case_number': request.case_number,
                    'content': request.request_reason,
                    'recipient': request.requested_from_name,
                    'report_type': request.report_type,
                    'status': request.status,
                    'urgency': request.urgency,
                    'timestamp': request.requested_at.isoformat(),
                    'details': {
                        'due_date': request.due_date.isoformat() if request.due_date else None,
                        'completed_at': request.completed_at.isoformat() if request.completed_at else None
                    }
                })
            
            # 3. Get notifications sent to judge
            notifications = JudgeNotification.objects.filter(judge_id=judge_id)
            if case_number:
                notifications = notifications.filter(related_case_id=case_number)
            
            for notification in notifications[:10]:  # Limit recent notifications
                communications.append({
                    'type': 'notification',
                    'id': str(notification.id),
                    'case_number': notification.related_case_id,
                    'content': notification.message,
                    'title': notification.title,
                    'notification_type': notification.notification_type,
                    'is_read': notification.is_read,
                    'priority': notification.priority,
                    'timestamp': notification.created_at.isoformat()
                })
            
            # Sort all communications by timestamp (newest first)
            communications.sort(key=lambda x: x['timestamp'], reverse=True)
            
            return Response({
                'all_communications': communications,
                'total_communications': len(communications),
                'summary': {
                    'remarks': len([c for c in communications if c['type'] == 'remark']),
                    'report_requests': len([c for c in communications if c['type'] == 'report_request']),
                    'notifications': len([c for c in communications if c['type'] == 'notification'])
                }
            })
            
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
