from rest_framework import serializers
from .models import PublicUser
from .models import CASES

class PublicUserSerializer(serializers.ModelSerializer):
    id = serializers.SerializerMethodField()

    def get_id(self, obj):
        return str(obj.id)

    class Meta:
        model = PublicUser
        fields = '__all__'



class CaseSummarySerializer(serializers.ModelSerializer):
    class Meta:
        model = CASES
        fields = ['case_number', 'case_detail', 'date', 'fir_number', 'fir_upload', 'police_station']

from .models import Message

class MessageSerializer(serializers.ModelSerializer):
    id = serializers.SerializerMethodField()
    case = serializers.SerializerMethodField()
    sender_user = serializers.SerializerMethodField()
    receiver_lawyer = serializers.SerializerMethodField()

    class Meta:
        model = Message
        fields = ['id', 'case', 'sender_user', 'receiver_lawyer', 'text', 'timestamp']

    def get_id(self, obj):
        return str(obj.id)
    

    def get_case(self, obj):
        return str(obj.case_id) if obj.case_id else None

    def get_sender_user(self, obj):
        return str(obj.sender_user_id) if obj.sender_user_id else None

    def get_receiver_lawyer(self, obj):
        return str(obj.receiver_lawyer_id) if obj.receiver_lawyer_id else None
