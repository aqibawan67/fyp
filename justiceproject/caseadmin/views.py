from django.shortcuts import render
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from .models import CASES
from .serializers import CaseSerializer
from core.models import CustomUser
from datetime import datetime, timezone, date
from django.utils import timezone
from django.http import StreamingHttpResponse
from django.core.mail import send_mail
from django.conf import settings
import json

class CreateCaseView(APIView):
    def post(self, request):
        data = request.data.copy()
        
        # Debug the incoming data
        print(f"Initial data: {data}")
        
        # Handle the case datetime field if provided
        if 'datetime' in data:
            try:
                # Parse the ISO datetime string
                import datetime
                dt = datetime.datetime.fromisoformat(data['datetime'])
                data['date'] = dt.date()
            except (ValueError, TypeError):
                pass
        if 'fir_number' in data and data['fir_number'] == '':

            data['fir_number'] = None    
                
        city = data.get('city', '').strip()
        town = data.get('town', '').strip()

        # Find users in this police station
        matching_users = []
        for user in CustomUser.objects.all():
            user_city = (user.city or '').strip()
            user_towns = [t.strip() for t in (user.towns or [])]
            if user_city.lower() == city.lower() and any(town.lower() == t.lower() for t in user_towns):
                matching_users.append(user)
        
        if not matching_users:
            return Response({'detail': 'No police station found for this town/city.'}, status=400)
        
        # Use the police station from first matching user
        data['police_station'] = matching_users[0].police_station
        
        # Get user IDs as strings
        user_ids = [str(u.id) for u in matching_users]
        
        # Convert the list to JSON string - this is the key fix
        data['assigned_to'] = json.dumps(user_ids)
        
        # Debug the processed data
        print(f"Processed data assigned_to: {data['assigned_to']}")
        print(f"Type: {type(data['assigned_to'])}")
        
        serializer = CaseSerializer(data=data)
        if serializer.is_valid():
            case = serializer.save()
            
            # Send email notifications to assigned users
            self.send_assignment_notifications(case)
            
            # Return response
            return Response(
                CaseSerializer(case).data, 
                status=status.HTTP_201_CREATED
            )
        
        print("SERIALIZER ERRORS:", serializer.errors)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    def send_assignment_notifications(self, case):
        """Send email notifications to all users assigned to this case"""
        try:
            # Extract the assigned user IDs
            assigned_ids = case.assigned_to
            if isinstance(assigned_ids, str):
                try:
                    assigned_ids = json.loads(assigned_ids)
                except (json.JSONDecodeError, TypeError):
                    print("Failed to parse assigned_to JSON")
                    return
            
            if not assigned_ids:
                return
                
            # Format case details for the email
            case_details = self.format_case_details(case)
            
            # Get users and send emails
            for user_id in assigned_ids:
                try:
                    user = CustomUser.objects.get(id=user_id)
                    if user.email:
                        self.send_assignment_email(user, case, case_details)
                except CustomUser.DoesNotExist:
                    print(f"User with ID {user_id} not found")
                except Exception as e:
                    print(f"Error sending email to user {user_id}: {str(e)}")
        
        except Exception as e:
            print(f"Error in send_assignment_notifications: {str(e)}")
    
    def format_case_details(self, case):
        """Format case details for email content"""
        details = []
        details.append(f"Case Number: {case.case_number}")
        details.append(f"Date: {case.date}")
        details.append(f"Location: {case.location}")
        details.append(f"City: {case.city}")
        details.append(f"Town: {case.town}")
        details.append(f"Police Station: {case.police_station}")
        details.append(f"Case Type: {case.case_type}")
        details.append(f"Status: {case.status}")
        
        if case.fir_number:
            details.append(f"FIR Number: {case.fir_number}")
        
        if case.case_detail:
            details.append(f"\nCase Details:\n{case.case_detail}")
        
        return "\n".join(details)
    
    def send_assignment_email(self, user, case, case_details):
        """Send an email notification to a single user"""
        subject = f"New Case Assignment: Case #{case.case_number}"
        
        message = f"""
Hello {user.username},

You have been assigned to a new case by the administrator.

Case Details:
{case_details}

Please log in to the Justice Management System to view the full case details and take appropriate action.

Thank you,
Justice Management System
"""
        
        from_email = getattr(settings, 'DEFAULT_FROM_EMAIL', 'noreply@justice-system.com')
        
        send_mail(
            subject=subject,
            message=message,
            from_email=from_email,
            recipient_list=[user.email],
            fail_silently=True,  # Set to True to prevent email errors from breaking the flow
        )
        print(f"Assignment notification sent to {user.email}")

class checkdetailAssigned(APIView):
    def get(self, request):
        try:
            case_id = request.query_params.get('case_id')
            if not case_id:
                return Response({"error": "case_id parameter is required"}, status=status.HTTP_400_BAD_REQUEST)

            case = CASES.objects.get(id=case_id)
            assigned_users = CustomUser.objects.filter(id__in=case.assigned_to)
            assigned_user_details = [
                {
                    "id": str(user.id),
                    "username": user.username,
                    "email": user.email,
                    "role": user.role,
                    "police_station": user.police_station,
                    "city": user.city
                } for user in assigned_users
            ]
            print("ASSIGNED USERS:", assigned_user_details)
            return Response(assigned_user_details)
        except CASES.DoesNotExist:
            return Response({"error": "Case not found"}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            print(f"Error in checkdetailAssigned: {str(e)}")
            return Response({"error": "An error occurred"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        
class CityTownListView(APIView):
    def get(self, request):
        users = CustomUser.objects.all()
        cities = set()
        towns = set()
        for user in users:
            if user.city:
                cities.add(user.city)
            if user.towns:
                for t in user.towns:
                    towns.add(t)
        return Response({
            "cities": sorted(list(cities)),
            "towns": sorted(list(towns)),
        })

class CaseStatsView(APIView):
    def get(self, request):
        total = CASES.objects.count()
        pending = CASES.objects.filter(status="pending").count()
        active = CASES.objects.filter(status="active").count()
        complete = CASES.objects.filter(status="complete").count()
        progress = (complete / total * 100) if total else 0
        return Response({
            "total": total,
            "pending": pending,
            "active": active,
            "complete": complete,
            "progress": round(progress, 2)
        })


class caseslistView(APIView):
    def get(self, request):
        try:
            cases = CASES.objects.all()
            serializer = CaseSerializer(cases, many=True)
            return Response(serializer.data)
        except Exception as e:
            print(f"Error in caseslistView: {str(e)}")
            return Response(
                {"error": "Failed to fetch cases"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class PendingCasesWithDaysView(APIView):
    def get(self, request):
        try:
            # Get all cases with status "pending"
            pending_cases = CASES.objects.filter(status="pending")
            
            # Get today's date
            now = timezone.now().date()  # Example: 2025-06-15
            
            result = []
            for case in pending_cases:
                # Get case creation date
                case_date = case.date.date() if hasattr(case.date, 'date') else case.date
                # Example case_date: 2025-06-01
                
                # Calculate days pending: today - case creation date
                # Example: 2025-06-15 - 2025-06-01 = 14 days
                days_pending = (now - case_date).days if case_date else None
                
                result.append({
                    "days_pending": days_pending,  # Shows number of days case has been pending
                    "id": str(case.id),
                    "email": case.phone,
                    "case_detail": case.case_detail,
                    "date": case.date,
                    "location": case.location,
                    "city": case.city,
                    "town": case.town,
                    "police_station": case.police_station,
                })
            return Response(result)
        except Exception as e:
            print(f"Error in PendingCasesWithDaysView: {str(e)}")
            return Response(
                {"error": "Failed to fetch pending cases"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

def case_notifications(request):
    def event_stream():
        while True:
            # Logic to check for new cases (e.g., polling the database)
            new_cases = CASES.objects.filter(status="new")  # Example filter
            for case in new_cases:
                yield f"data: New case created: {case.case_detail}\n\n"

    return StreamingHttpResponse(event_stream(), content_type="text/event-stream")

class LocationsDataView(APIView):
    def get(self, request):
        """Return cities with their related towns and police stations"""
        try:
            # Get all users with police station and city/town info
            users = CustomUser.objects.exclude(police_station__isnull=True)
            
            # Build city -> towns -> stations structure
            city_data = {}
            for user in users:
                if not user.city or not user.towns:
                    continue
                
                city = user.city
                if city not in city_data:
                    city_data[city] = {"towns": [], "police_stations": {}}
                
                # Add towns for this city
                for town in user.towns:
                    if town and town not in city_data[city]["towns"]:
                        city_data[city]["towns"].append(town)
                    
                    # Link police station to town
                    if town and user.police_station:
                        if town not in city_data[city]["police_stations"]:
                            city_data[city]["police_stations"][town] = []
                        
                        if user.police_station not in city_data[city]["police_stations"][town]:
                            city_data[city]["police_stations"][town].append(user.police_station)
            
            # Prepare final response
            result = {
                "cities": list(city_data.keys()),
                "city_town_mapping": {
                    city: data["towns"] for city, data in city_data.items()
                },
                "town_station_mapping": {
                    city: data["police_stations"] for city, data in city_data.items()
                }
            }
            
            return Response(result)
            
        except Exception as e:
            print(f"Error in LocationsDataView: {str(e)}")
            return Response(
                {"error": "Failed to fetch location data"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
# Add to caseadmin/views.py

from lawyer.models import LAWYER
from lawyer.serializers import LawyerSerializer

class CaseLawyerAssignmentView(APIView):
    def get(self, request):
        """Get all cases with their current lawyer assignments and available lawyers"""
        try:
            # Get all cases
            cases = CASES.objects.all()
            cases_data = []
            
            for case in cases:
                # Get assigned lawyer info if exists
                assigned_lawyer = None
                if hasattr(case, 'assigned_lawyer_id') and case.assigned_lawyer_id:
                    try:
                        lawyer = LAWYER.objects.get(id=case.assigned_lawyer_id)
                        assigned_lawyer = {
                            'id': str(lawyer.id),
                            'name': lawyer.name,
                            'position': lawyer.get_position_display(),
                            'specialization': lawyer.specialization,
                            'email': lawyer.email,
                            'phone': lawyer.phone
                        }
                    except LAWYER.DoesNotExist:
                        pass
                
                case_info = {
                    'id': str(case.id),
                    'case_number': case.case_number,
                    'case_type': case.case_type,
                    'date': case.date,
                    'location': case.location,
                    'city': case.city,
                    'town': case.town,
                    'police_station': case.police_station,
                    'status': case.status,
                    'case_detail': case.case_detail[:100] + '...' if len(case.case_detail or '') > 100 else case.case_detail,
                    'assigned_lawyer': assigned_lawyer,
                    'has_lawyer': assigned_lawyer is not None
                }
                cases_data.append(case_info)
            
            # Get all available lawyers
            lawyers = LAWYER.objects.filter(status='active').order_by('name')
            lawyers_data = []
            
            for lawyer in lawyers:
                lawyer_info = {
                    'id': str(lawyer.id),
                    'name': lawyer.name,
                    'email': lawyer.email,
                    'phone': lawyer.phone,
                    'cnic': lawyer.cnic,
                    'lawyer_id': lawyer.lawyer_id,
                    'address': lawyer.address,
                    'position': lawyer.get_position_display(),
                    'position_code': lawyer.position,
                    'rank_id': lawyer.rank_id,
                    'specialization': lawyer.specialization,
                    'court_access': lawyer.court_access,
                    'profile_image': lawyer.profile_image.url if lawyer.profile_image else None,
                    'status': lawyer.status,
                    'join_date': lawyer.join_date,
                    'cases_count': self.get_lawyer_cases_count(lawyer.id)
                }
                lawyers_data.append(lawyer_info)
            
            return Response({
                'cases': cases_data,
                'lawyers': lawyers_data,
                'total_cases': len(cases_data),
                'total_lawyers': len(lawyers_data),
                'assigned_cases': len([c for c in cases_data if c['has_lawyer']]),
                'unassigned_cases': len([c for c in cases_data if not c['has_lawyer']])
            })
            
        except Exception as e:
            print(f"Error in CaseLawyerAssignmentView: {str(e)}")
            return Response(
                {"error": "Failed to fetch case-lawyer data"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    def get_lawyer_cases_count(self, lawyer_id):
        """Get number of cases assigned to a lawyer"""
        try:
            # Assuming you have a field in CASES model for lawyer assignment
            # If not, you'll need to add this field to your CASES model
            return CASES.objects.filter(assigned_lawyer_id=str(lawyer_id)).count()
        except:
            return 0

class AssignLawyerToCaseView(APIView):
    def post(self, request):
        """Assign a lawyer to a case"""
        try:
            case_id = request.data.get('case_id')
            lawyer_id = request.data.get('lawyer_id')
            
            if not case_id or not lawyer_id:
                return Response({
                    'error': 'Both case_id and lawyer_id are required'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            # Get the case
            try:
                case = CASES.objects.get(id=case_id)
            except CASES.DoesNotExist:
                return Response({
                    'error': 'Case not found'
                }, status=status.HTTP_404_NOT_FOUND)
            
            # Get the lawyer
            try:
                lawyer = LAWYER.objects.get(id=lawyer_id)
                if lawyer.status != 'active':
                    return Response({
                        'error': 'Cannot assign inactive lawyer'
                    }, status=status.HTTP_400_BAD_REQUEST)
            except LAWYER.DoesNotExist:
                return Response({
                    'error': 'Lawyer not found'
                }, status=status.HTTP_404_NOT_FOUND)
            
            # Assign lawyer to case
            case.assigned_lawyer_id = str(lawyer_id)
            case.save()
            
            # Send notification to lawyer
            self.send_lawyer_assignment_notification(lawyer, case)
            
            return Response({
                'message': 'Lawyer assigned successfully',
                'case_id': str(case.id),
                'lawyer_id': str(lawyer.id),
                'lawyer_name': lawyer.name,
                'case_number': case.case_number
            })
            
        except Exception as e:
            print(f"Error in AssignLawyerToCaseView: {str(e)}")
            return Response({
                'error': 'Failed to assign lawyer'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    def send_lawyer_assignment_notification(self, lawyer, case):
        """Send email notification to lawyer about case assignment"""
        try:
            subject = f"New Case Assignment: {case.case_number}"
            
            message = f"""
Hello {lawyer.name},

You have been assigned to a new case.

Case Details:
- Case Number: {case.case_number}
- Case Type: {case.case_type}
- Date: {case.date}
- Location: {case.location}, {case.city}, {case.town}
- Police Station: {case.police_station}
- Status: {case.status}

Case Summary:
{case.case_detail}

Please log in to the Justice Management System to view full case details.

Best regards,
Justice Management System
"""
            
            from_email = getattr(settings, 'DEFAULT_FROM_EMAIL', 'noreply@justice-system.com')
            
            send_mail(
                subject=subject,
                message=message,
                from_email=from_email,
                recipient_list=[lawyer.email],
                fail_silently=True,
            )
            print(f"Assignment notification sent to lawyer {lawyer.email}")
            
        except Exception as e:
            print(f"Error sending lawyer notification: {str(e)}")

class RemoveLawyerFromCaseView(APIView):
    def post(self, request):
        """Remove lawyer from a case"""
        try:
            case_id = request.data.get('case_id')
            
            if not case_id:
                return Response({
                    'error': 'case_id is required'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            try:
                case = CASES.objects.get(id=case_id)
            except CASES.DoesNotExist:
                return Response({
                    'error': 'Case not found'
                }, status=status.HTTP_404_NOT_FOUND)
            
            # Remove lawyer assignment
            previous_lawyer_id = case.assigned_lawyer_id if hasattr(case, 'assigned_lawyer_id') else None
            case.assigned_lawyer_id = None
            case.save()
            
            return Response({
                'message': 'Lawyer removed from case successfully',
                'case_id': str(case.id),
                'case_number': case.case_number,
                'previous_lawyer_id': previous_lawyer_id
            })
            
        except Exception as e:
            print(f"Error in RemoveLawyerFromCaseView: {str(e)}")
            return Response({
                'error': 'Failed to remove lawyer'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class LawyerDetailView(APIView):
    def get(self, request, lawyer_id):
        """Get detailed information about a specific lawyer"""
        try:
            lawyer = LAWYER.objects.get(id=lawyer_id)
            
            # Get cases assigned to this lawyer
            assigned_cases = CASES.objects.filter(assigned_lawyer_id=str(lawyer_id))
            cases_data = []
            
            for case in assigned_cases:
                cases_data.append({
                    'id': str(case.id),
                    'case_number': case.case_number,
                    'case_type': case.case_type,
                    'date': case.date,
                    'status': case.status,
                    'location': f"{case.location}, {case.city}",
                    'police_station': case.police_station
                })
            
            lawyer_data = {
                'id': str(lawyer.id),
                'name': lawyer.name,
                'email': lawyer.email,
                'phone': lawyer.phone,
                'cnic': lawyer.cnic,
                'lawyer_id': lawyer.lawyer_id,
                'address': lawyer.address,
                'position': lawyer.get_position_display(),
                'position_code': lawyer.position,
                'rank_id': lawyer.rank_id,
                'specialization': lawyer.specialization,
                'court_access': lawyer.court_access,
                'profile_image': lawyer.profile_image.url if lawyer.profile_image else None,
                'status': lawyer.status,
                'join_date': lawyer.join_date,
                'assigned_cases': cases_data,
                'total_cases': len(cases_data),
                'active_cases': len([c for c in cases_data if c['status'] in ['pending', 'active']]),
                'completed_cases': len([c for c in cases_data if c['status'] == 'complete'])
            }
            
            return Response(lawyer_data)
            
        except LAWYER.DoesNotExist:
            return Response({
                'error': 'Lawyer not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            print(f"Error in LawyerDetailView: {str(e)}")
            return Response({
                'error': 'Failed to fetch lawyer details'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class LawyersStatsView(APIView):
    
    def get(self, request):
        """Get statistics about lawyers"""
        try:
            total_lawyers = LAWYER.objects.count()
            active_lawyers = LAWYER.objects.filter(status='active').count()
            inactive_lawyers = LAWYER.objects.filter(status='inactive').count()
            
            # Count by position
            position_stats = {}
            for choice in LAWYER._meta.get_field('position').choices:
                position_code, position_name = choice
                count = LAWYER.objects.filter(position=position_code).count()
                position_stats[position_name] = count
            
            # Recent assignments (last 30 days)
            from datetime import datetime, timedelta
            thirty_days_ago = datetime.now() - timedelta(days=30)
            recent_assignments = CASES.objects.filter(
                assigned_lawyer_id__isnull=False,
                date__gte=thirty_days_ago
            ).count()
            
            return Response({
                'total_lawyers': total_lawyers,
                'active_lawyers': active_lawyers,
                'inactive_lawyers': inactive_lawyers,
                'position_distribution': position_stats,
                'recent_assignments': recent_assignments,
                'assignment_rate': round((recent_assignments / total_lawyers * 100), 2) if total_lawyers > 0 else 0
            })
            
        except Exception as e:
            print(f"Error in LawyersStatsView: {str(e)}")
            return Response({
                'error': 'Failed to fetch lawyer statistics'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)