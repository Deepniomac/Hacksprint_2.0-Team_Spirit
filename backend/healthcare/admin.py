from django.contrib import admin

from .models import Appointment, Conversation, ConversationMessage, HealthParameter, HealthRecord, Reminder

admin.site.register(HealthRecord)
admin.site.register(Appointment)
admin.site.register(Reminder)
admin.site.register(HealthParameter)
admin.site.register(Conversation)
admin.site.register(ConversationMessage)
