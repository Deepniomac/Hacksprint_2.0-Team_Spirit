from django.conf import settings
from django.db import models
from django.utils import timezone


class HealthRecord(models.Model):
    CATEGORY_CHOICES = [('bloodTest', 'Blood test'), ('prescription', 'Prescription'), ('consultation', 'Consultation'), ('imaging', 'Imaging')]
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='health_records')
    file = models.FileField(upload_to='records/%Y/%m/', blank=True)
    title = models.CharField(max_length=255, default='Untitled record')
    category = models.CharField(max_length=32, choices=CATEGORY_CHOICES, default='bloodTest')
    extracted_data = models.JSONField(default=dict, blank=True)
    uploaded_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ['-uploaded_at']


class HealthParameter(models.Model):
    record = models.ForeignKey(HealthRecord, on_delete=models.CASCADE, related_name='parameters')
    name = models.CharField(max_length=120)
    value = models.FloatField()
    unit = models.CharField(max_length=30, blank=True)
    reference_range = models.CharField(max_length=80, blank=True)
    recorded_at = models.DateField()


class Appointment(models.Model):
    STATUS_CHOICES = [('Requested', 'Requested'), ('Confirmed', 'Confirmed'), ('Completed', 'Completed'), ('Cancelled', 'Cancelled')]
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='appointments')
    facility_id = models.CharField(max_length=120, default='')
    facility_name = models.CharField(max_length=255, default='')
    department = models.CharField(max_length=150, default='')
    date = models.DateField(default=timezone.localdate)
    time = models.CharField(max_length=40, default='')
    reason = models.TextField(default='')
    status = models.CharField(max_length=16, choices=STATUS_CHOICES, default='Requested')
    token_number = models.CharField(max_length=32, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['date', 'time']


class Reminder(models.Model):
    TYPE_CHOICES = [('medicine', 'Medicine'), ('appointment', 'Appointment')]
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='reminders')
    type = models.CharField(max_length=16, choices=TYPE_CHOICES, default='medicine')
    title = models.CharField(max_length=255, default='')
    time = models.CharField(max_length=40, default='')
    frequency = models.CharField(max_length=80, blank=True)
    notes = models.TextField(blank=True)
    is_taken = models.BooleanField(default=False)
    taken_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['time', 'created_at']


class Conversation(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='conversations')
    created_at = models.DateTimeField(auto_now_add=True)


class ConversationMessage(models.Model):
    PRIORITIES = [('green', 'Green'), ('yellow', 'Yellow'), ('red', 'Red')]
    conversation = models.ForeignKey(Conversation, on_delete=models.CASCADE, related_name='messages')
    sender = models.CharField(max_length=8, choices=[('user', 'User'), ('ai', 'AI')])
    text = models.TextField()
    language = models.CharField(max_length=5, default='en')
    care_priority = models.CharField(max_length=8, choices=PRIORITIES, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
