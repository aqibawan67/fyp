from rest_framework import serializers
from forensic.models import ForensicEvidence


class ForensicEvidenceSerializer(serializers.ModelSerializer):
    id = serializers.CharField(read_only=True)

    class Meta:
        model = ForensicEvidence
        fields = "__all__"
        