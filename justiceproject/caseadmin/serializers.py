from rest_framework import serializers
from .models import CASES
from core.models import CustomUser
from bson import ObjectId
import json

class CaseSerializer(serializers.ModelSerializer):
    id = serializers.CharField(read_only=True)
    case_number = serializers.IntegerField(read_only=True)
    assigned_users = serializers.SerializerMethodField(read_only=True)
    
    # Define assigned_to as a JSON string field - this is critical
    assigned_to = serializers.JSONField(required=False)
    
    class Meta:
        model = CASES
        fields = '__all__'
    
    def to_internal_value(self, data):
        """
        Handle assigned_to field conversion before validation
        """
        # Convert assigned_to to JSON string if it's a list
        if 'assigned_to' in data and isinstance(data['assigned_to'], list):
            data = data.copy()  # Create a mutable copy
            data['assigned_to'] = json.dumps(data['assigned_to'])
        
        return super().to_internal_value(data)
    
    def to_representation(self, instance):
        """Convert ObjectIds to strings in all fields that might contain them"""
        rep = super().to_representation(instance)
        
        # Handle assigned_to field
        if 'assigned_to' in rep and instance.assigned_to:
            # If it's a string, try to parse it as JSON
            if isinstance(instance.assigned_to, str):
                try:
                    rep['assigned_to'] = json.loads(instance.assigned_to)
                except (json.JSONDecodeError, TypeError):
                    rep['assigned_to'] = []
            else:
                # If it's already a list, just convert any ObjectIds to strings
                rep['assigned_to'] = [str(user_id) for user_id in instance.assigned_to]
        
        return rep
    
    def get_assigned_users(self, obj):
        """Return detailed information about assigned users"""
        user_data = []
        
        if not obj.assigned_to:
            return user_data
        
        # Parse assigned_to if it's a JSON string
        assigned_ids = obj.assigned_to
        if isinstance(assigned_ids, str):
            try:
                assigned_ids = json.loads(assigned_ids)
            except (json.JSONDecodeError, TypeError):
                return user_data
        
        # Now process each ID
        for user_id in assigned_ids:
            try:
                user_id_str = str(user_id)
                user = CustomUser.objects.get(id=user_id_str)
                user_data.append({
                    'id': str(user.id),
                    'username': user.username,
                    'email': user.email,
                    'role': user.role,
                    'city': user.city if user.city else 'N/A',
                    'police_station': user.police_station if user.police_station else 'N/A',
                })
            except CustomUser.DoesNotExist:
                # Add placeholder for missing users
                user_data.append({
                    'id': str(user_id),
                    'username': 'Unknown User',
                    'email': 'not_found@example.com',
                    'role': 'unknown',
                })
            except Exception as e:
                print(f"Error fetching user {user_id}: {e}")
        
        return user_data

    def validate_assigned_to(self, value):
        """Custom validation for assigned_to field"""
        # If it's a string, try to parse as JSON
        if isinstance(value, str):
            try:
                return json.loads(value)
            except (json.JSONDecodeError, TypeError):
                raise serializers.ValidationError("Invalid JSON format for assigned_to")
        
        # If it's a list, ensure all items are strings
        if isinstance(value, list):
            return [str(user_id) for user_id in value]
        
        # Otherwise, return as is
        return value

class CaseBriefSerializer(serializers.ModelSerializer):
    """A lightweight serializer for list views"""
    id = serializers.CharField(read_only=True)
    assigned_count = serializers.SerializerMethodField(read_only=True)
    
    class Meta:
        model = CASES
        fields = ['id', 'case_number', 'case_detail', 'date', 'status', 
                 'city', 'police_station', 'forensic_needed', 'assigned_count']
    
    def get_assigned_count(self, obj):
        return len(obj.assigned_to) if obj.assigned_to else 0
    








class CaseSummarySerializer(serializers.ModelSerializer):
    id = serializers.SerializerMethodField()

    class Meta:
        model = CASES
        fields = ['id','case_number', 'case_detail', 'date', 'fir_number', 'fir_upload', 'police_station']
    def get_id(self, obj):
        return str(obj.id) if isinstance(obj.id, ObjectId) else obj.id
