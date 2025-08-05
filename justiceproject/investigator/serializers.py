from rest_framework import serializers
from .models import EvidenceRequest, InvestigatorEvidence, ProsecutorRequest
from core.models import CustomUser
from caseadmin.models import CASES

class UserDetailSerializer(serializers.ModelSerializer):
    id = serializers.CharField(read_only=True)
    cnic = serializers.CharField()
    class Meta:
        model = CustomUser
        fields = ['id', 'username', 'email', 'cnic', 'role', 'city', 'police_station']

class CaseDetailSerializer(serializers.ModelSerializer):
    id = serializers.CharField(read_only=True)
    class Meta:
        model = CASES
        fields = ['id', 'case_number', 'case_detail', 'date', 'location', 'city', 'town', 'police_station', 'phone', 'assigned_to']

class EvidenceRequestSerializer(serializers.ModelSerializer):
    
    id = serializers.CharField(read_only=True)
    case_id = serializers.CharField()
    case_number = serializers.CharField()
    case_detail = serializers.CharField()
    investigator_id = serializers.CharField()
    forensic_user_id = serializers.CharField(allow_null=True, required=False)
    case = serializers.SerializerMethodField()
    investigator = serializers.SerializerMethodField()
    forensic = serializers.SerializerMethodField()

    class Meta:
        model = EvidenceRequest
        fields = '__all__'

    def get_case(self, obj):
        try:
            case = CASES.objects.get(id=obj.case_id)
            return CaseDetailSerializer(case).data
        except CASES.DoesNotExist:
            return None

    def get_investigator(self, obj):
        try:
            user = CustomUser.objects.get(username=obj.investigator_id)
            return UserDetailSerializer(user).data
        except CustomUser.DoesNotExist:
            return None

    def get_forensic(self, obj):
        try:
            user = CustomUser.objects.get(id=obj.forensic_user_id)
            return UserDetailSerializer(user).data
        except CustomUser.DoesNotExist:
            return None

class InvestigatorEvidenceSerializer(serializers.ModelSerializer):
    id = serializers.CharField(read_only=True)

    class Meta:
        model = InvestigatorEvidence
        fields = '__all__'

class ProsecutorCaseRequestSerializer(serializers.ModelSerializer):
    id = serializers.CharField(read_only=True)
    case_id = serializers.CharField()
    case_number = serializers.CharField(read_only=True)
    investigator_id = serializers.CharField(read_only=True)
    
    class Meta:
        model = ProsecutorRequest
        fields = '__all__'
        
    def to_representation(self, instance):
        data = super().to_representation(instance)
        # Convert file fields to URLs if they exist
        if instance.investigation_report:
            data['investigation_report'] = instance.investigation_report.url
        return data