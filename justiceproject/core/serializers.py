from rest_framework import serializers
from .models import CustomUser

class UserSerializer(serializers.ModelSerializer):
    id = serializers.CharField(read_only=True)
    towns = serializers.ListField(child=serializers.CharField(), required=False)

    class Meta:
        model = CustomUser
        fields = [
            'id', 'email', 'username', 'password', 'role', 'otp', 'otp_verified',
            'city', 'police_station', 'towns' ,'cnic'
        ]
        extra_kwargs = {'password': {'write_only': True}}

    def create(self, validated_data):
        return CustomUser.objects.create(**validated_data)