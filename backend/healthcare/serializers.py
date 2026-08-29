from rest_framework import serializers
from .models import Appointment, HealthParameter, HealthRecord, Reminder


class HealthParameterSerializer(serializers.ModelSerializer):
    parameter = serializers.CharField(source='name', read_only=True)
    referenceRange = serializers.CharField(source='reference_range', required=False, allow_blank=True)
    class Meta:
        model = HealthParameter
        fields = ['name', 'parameter', 'value', 'unit', 'referenceRange', 'reference_range', 'recorded_at']


class HealthRecordSerializer(serializers.ModelSerializer):
    extractedBiomarkers = HealthParameterSerializer(source='parameters', many=True, read_only=True)
    previewUrl = serializers.SerializerMethodField()
    date = serializers.DateTimeField(source='uploaded_at', read_only=True)
    class Meta:
        model = HealthRecord
        fields = ['id', 'title', 'category', 'file', 'previewUrl', 'extracted_data', 'extractedBiomarkers', 'uploaded_at', 'date']
        read_only_fields = ['extracted_data', 'uploaded_at']
    def get_previewUrl(self, obj):
        request = self.context.get('request')
        return request.build_absolute_uri(obj.file.url) if obj.file and request else (obj.file.url if obj.file else '')
    def to_representation(self, instance):
        result = super().to_representation(instance)
        result.update({k: v for k, v in (instance.extracted_data or {}).items() if k not in result})
        result['year'] = str(instance.uploaded_at.year)
        return result


class AppointmentSerializer(serializers.ModelSerializer):
    tokenNumber = serializers.CharField(source='token_number', read_only=True)
    facilityId = serializers.CharField(source='facility_id', required=False, allow_blank=True)
    facilityName = serializers.CharField(source='facility_name', required=False, allow_blank=True)

    class Meta:
        model = Appointment
        fields = ['id', 'facilityId', 'facility_id', 'facilityName', 'facility_name', 'department', 'date', 'time', 'reason', 'status', 'tokenNumber', 'token_number', 'created_at']
        extra_kwargs = {
            'facility_id': {'required': False, 'allow_blank': True},
            'facility_name': {'required': False, 'allow_blank': True},
            'department': {'required': False, 'allow_blank': True},
            'reason': {'required': False, 'allow_blank': True},
            'time': {'required': False, 'allow_blank': True},
            'status': {'required': False, 'allow_blank': True},
        }

    def validate(self, attrs):
        if 'facilityId' in self.initial_data and 'facility_id' not in attrs:
            attrs['facility_id'] = self.initial_data['facilityId']
        if 'facilityName' in self.initial_data and 'facility_name' not in attrs:
            attrs['facility_name'] = self.initial_data['facilityName']
        return attrs

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data['facilityId'] = instance.facility_id
        data['facility_id'] = instance.facility_id
        data['facilityName'] = instance.facility_name
        data['facility_name'] = instance.facility_name
        data['tokenNumber'] = instance.token_number
        data['token_number'] = instance.token_number
        return data


class ReminderSerializer(serializers.ModelSerializer):
    isTaken = serializers.BooleanField(source='is_taken', required=False)
    takenAt = serializers.DateTimeField(source='taken_at', read_only=True)
    medicineName = serializers.CharField(source='title', required=False, allow_blank=True)
    instructions = serializers.CharField(source='notes', required=False, allow_blank=True)
    period = serializers.CharField(source='frequency', required=False, allow_blank=True)

    class Meta:
        model = Reminder
        fields = ['id', 'type', 'title', 'medicineName', 'time', 'frequency', 'period', 'notes', 'instructions', 'isTaken', 'is_taken', 'takenAt', 'taken_at']
        extra_kwargs = {
            'title': {'required': False, 'allow_blank': True},
            'time': {'required': False, 'allow_blank': True},
            'type': {'required': False, 'allow_blank': True},
            'notes': {'required': False, 'allow_blank': True},
            'frequency': {'required': False, 'allow_blank': True},
            'is_taken': {'required': False},
        }

    def validate(self, attrs):
        title = attrs.get('title') or self.initial_data.get('medicineName') or self.initial_data.get('title')
        if not title and not getattr(self.instance, 'title', None):
            raise serializers.ValidationError({'title': 'A reminder title is required.'})
        if title and not attrs.get('title'):
            attrs['title'] = title
        if 'isTaken' in self.initial_data and 'is_taken' not in attrs:
            attrs['is_taken'] = self.initial_data['isTaken']
        return attrs

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data['medicineName'] = instance.title
        data['title'] = instance.title
        data['instructions'] = instance.notes
        data['notes'] = instance.notes
        data['period'] = instance.frequency
        data['frequency'] = instance.frequency
        data['isTaken'] = instance.is_taken
        data['is_taken'] = instance.is_taken
        data['takenAt'] = instance.taken_at
        data['taken_at'] = instance.taken_at
        return data
