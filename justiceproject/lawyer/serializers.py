from rest_framework import serializers
from .models import LAWYER

class LawyerSerializer(serializers.ModelSerializer):
    id = serializers.SerializerMethodField()
    court_access = serializers.ListField(child=serializers.CharField(), required=False)

    def get_id(self, obj):
        return str(obj.id)

    class Meta:
        model = LAWYER
        fields = '__all__'
        read_only_fields = ['id', 'rank_id', 'join_date']