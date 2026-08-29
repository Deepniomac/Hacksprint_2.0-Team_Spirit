from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import AIChatView, AITTSView, AIVoiceView, AppointmentViewSet, EmergencyContactView, EmergencyNearbyView, FacilityNearbyView, GeocodeView, JourneyTimelineView, ProfileView, RecordViewSet, ReminderViewSet, SmartCareNavigationView

router = DefaultRouter()
router.register('records', RecordViewSet, basename='records')
router.register('appointments', AppointmentViewSet, basename='appointments')
router.register('reminders', ReminderViewSet, basename='reminders')
urlpatterns = [
    path('', include(router.urls)), path('profile/', ProfileView.as_view()),
    path('ai/chat/', AIChatView.as_view()), path('ai/voice/', AIVoiceView.as_view()), path('ai/tts/', AITTSView.as_view()),
    path('healthcare/nearby/', FacilityNearbyView.as_view()), path('healthcare/geocode/', GeocodeView.as_view()),
    path('healthcare/navigate/', SmartCareNavigationView.as_view()), path('journey/', JourneyTimelineView.as_view()),
    path('emergency/contact/', EmergencyContactView.as_view()), path('emergency/nearby/', EmergencyNearbyView.as_view()),
]
