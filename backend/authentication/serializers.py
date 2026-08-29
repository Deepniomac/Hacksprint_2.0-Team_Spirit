from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from .models import UserProfile


class UserProfileSerializer(serializers.ModelSerializer):
    preferredLanguage = serializers.CharField(source='preferred_language', required=False)
    bloodGroup = serializers.CharField(source='blood_group', required=False, allow_blank=True)
    chronicConditions = serializers.CharField(source='chronic_conditions', required=False, allow_blank=True)
    emergencyContact = serializers.SerializerMethodField()

    class Meta:
        model = UserProfile
        fields = [
            'name', 'age', 'gender', 'village', 'district', 'location', 'phone',
            'preferredLanguage', 'bloodGroup', 'chronicConditions', 'allergies',
            'emergencyContact',
        ]

    def get_emergencyContact(self, obj):
        return {
            'name': obj.emergency_contact_name,
            'phone': obj.emergency_contact_phone,
            'relation': obj.emergency_contact_relation,
        }

    def update(self, instance, validated_data):
        emergency = self.initial_data.get('emergencyContact', {})
        if emergency:
            instance.emergency_contact_name = emergency.get('name', instance.emergency_contact_name)
            instance.emergency_contact_phone = emergency.get('phone', instance.emergency_contact_phone)
            instance.emergency_contact_relation = emergency.get('relation', instance.emergency_contact_relation)

        if 'preferred_language' in validated_data:
            instance.preferred_language = validated_data['preferred_language']
        if 'blood_group' in validated_data:
            instance.blood_group = validated_data['blood_group']
        if 'chronic_conditions' in validated_data:
            instance.chronic_conditions = validated_data['chronic_conditions']

        for field in ('name', 'age', 'gender', 'village', 'district', 'location', 'phone', 'allergies'):
            if field in validated_data:
                setattr(instance, field, validated_data[field])

        instance.save()
        return instance


class RegisterSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=150)
    email = serializers.EmailField(required=False, allow_blank=True)
    phone = serializers.CharField(required=False, allow_blank=True, max_length=20)
    password = serializers.CharField(write_only=True, min_length=6)
    preferredLanguage = serializers.ChoiceField(
        choices=UserProfile.LANGUAGE_CHOICES,
        default='en',
        required=False,
    )

    def validate(self, attrs):
        email = (attrs.get('email') or '').strip()
        phone = (attrs.get('phone') or '').strip()

        if not email and not phone:
            raise serializers.ValidationError('Either email or phone is required.')

        if email and User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError({'email': 'Email already registered.'})

        if phone and UserProfile.objects.filter(phone=phone).exists():
            raise serializers.ValidationError({'phone': 'Phone number already registered.'})

        username = email.lower() if email else phone
        if User.objects.filter(username=username).exists():
            raise serializers.ValidationError('An account with this email or phone already exists.')

        attrs['email'] = email
        attrs['phone'] = phone
        attrs['username'] = username
        return attrs

    def validate_password(self, value):
        validate_password(value)
        return value

    def create(self, validated_data):
        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data.get('email') or '',
            password=validated_data['password'],
        )

        profile = user.profile
        profile.name = validated_data['name']
        profile.phone = validated_data.get('phone', '')
        profile.preferred_language = validated_data.get('preferredLanguage', 'en')
        profile.save()
        return user


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField(required=False, allow_blank=True)
    phone = serializers.CharField(required=False, allow_blank=True)
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        email = (attrs.get('email') or '').strip()
        phone = (attrs.get('phone') or '').strip()
        password = attrs.get('password')

        if not password:
            raise serializers.ValidationError({'password': 'Password is required.'})

        user = None
        if email:
            user = User.objects.filter(email__iexact=email).first()
            if not user:
                user = User.objects.filter(username=email.lower()).first()
        elif phone:
            profile = UserProfile.objects.filter(phone=phone).select_related('user').first()
            user = profile.user if profile else User.objects.filter(username=phone).first()
        else:
            raise serializers.ValidationError('Either email or phone is required.')

        if not user or not user.check_password(password):
            raise serializers.ValidationError('Invalid credentials.')

        if not user.is_active:
            raise serializers.ValidationError('This account has been deactivated.')

        attrs['user'] = user
        return attrs


class UserMeSerializer(serializers.ModelSerializer):
    profile = UserProfileSerializer()

    class Meta:
        model = User
        fields = ['id', 'email', 'username', 'profile']
