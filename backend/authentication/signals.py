from django.contrib.auth.models import User
from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import UserProfile


@receiver(post_save, sender=User)
def ensure_user_profile(sender, instance, created, **kwargs):
    if created:
        UserProfile.objects.get_or_create(
            user=instance,
            defaults={
                'name': '',
                'age': '',
                'gender': '',
                'village': '',
                'district': '',
                'location': '',
                'phone': '',
                'preferred_language': 'en',
                'blood_group': '',
                'chronic_conditions': '',
                'allergies': '',
                'emergency_contact_name': '',
                'emergency_contact_phone': '',
                'emergency_contact_relation': '',
            }
        )
