from django.utils import timezone
from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from authentication.serializers import UserMeSerializer, UserProfileSerializer
from .models import Appointment, Conversation, ConversationMessage, HealthParameter, HealthRecord, Reminder
from .serializers import AppointmentSerializer, HealthRecordSerializer, ReminderSerializer
from .services import (
    care_priority,
    extract_record,
    geocode,
    groq_chat,
    input_guardrail,
    nearby_facilities,
    output_guardrail,
    ai_chat_response,
    doctor_visit_summary,
    enforce_reply_language,
    simple_record_summary,
)
from .stt_service import transcribe
from .tts_service import synthesize


class UserScopedViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return self.queryset.filter(user=self.request.user)


class RecordViewSet(UserScopedViewSet):
    queryset = HealthRecord.objects.prefetch_related('parameters')
    serializer_class = HealthRecordSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def perform_create(self, serializer):
        file_obj = self.request.FILES.get('file')
        raw_text, parameters = extract_record(file_obj) if file_obj else ('', [])

        # Manual records submitted by the React app include the values in
        # ``extractedBiomarkers``. Preserve those values as real parameters so
        # they appear in record details and can participate in trend analysis.
        manual_biomarkers = self.request.data.get('extractedBiomarkers', [])
        if isinstance(manual_biomarkers, list):
            for biomarker in manual_biomarkers:
                try:
                    parameters.append({
                        'name': biomarker.get('parameter') or biomarker.get('name', ''),
                        'value': float(biomarker['value']),
                        'unit': biomarker.get('unit', ''),
                        'reference_range': biomarker.get('referenceRange') or biomarker.get('reference_range', ''),
                        'recorded_at': self.request.data.get('date') or timezone.localdate(),
                    })
                except (KeyError, TypeError, ValueError):
                    continue

        metadata_keys = (
            'categoryLabel', 'provider', 'doctor', 'summary',
            'trendTrajectory', 'aiPlainExplanation', 'doctorNotes',
        )
        extracted_data = {
            key: self.request.data[key]
            for key in metadata_keys
            if key in self.request.data
        }
        if raw_text:
            extracted_data['raw_text'] = raw_text
        language = self.request.data.get('language', self.request.user.profile.preferred_language)
        extracted_data['summary'] = extracted_data.get('summary') or simple_record_summary(
            self.request.data.get('title', 'Medical record'), parameters, language
        )
        extracted_data['aiPlainExplanation'] = extracted_data.get('aiPlainExplanation') or extracted_data['summary']
        if file_obj and not parameters:
            extracted_data['extractionNote'] = (
                'OCR could not confidently extract a supported structured value from this report. '
                'Please verify the original document and add values manually if needed.'
            )
            extracted_data['ocrConfidence'] = 'needs_verification'
        record = serializer.save(
            user=self.request.user,
            extracted_data=extracted_data,
        )
        HealthParameter.objects.bulk_create([
            HealthParameter(record=record, **parameter)
            for parameter in parameters if parameter.get('name')
        ])

    @action(detail=True, methods=['post'], url_path='reprocess')
    def reprocess(self, request, pk=None):
        record = self.get_object()
        if not record.file:
            return Response({'detail': 'This record has no uploaded file.'}, status=status.HTTP_400_BAD_REQUEST)
        record.file.open('rb')
        try:
            raw_text, parameters = extract_record(record.file)
        finally:
            record.file.close()

        record.parameters.all().delete()
        record.extracted_data['raw_text'] = raw_text
        language = request.data.get('language', request.user.profile.preferred_language)
        record.extracted_data['summary'] = simple_record_summary(record.title, parameters, language)
        record.extracted_data['aiPlainExplanation'] = record.extracted_data['summary']
        if parameters:
            record.extracted_data.pop('extractionNote', None)
        else:
            record.extracted_data['extractionNote'] = (
                'OCR could not confidently extract a supported structured value from this report. '
                'Please verify the original document and add values manually if needed.'
            )
            record.extracted_data['ocrConfidence'] = 'needs_verification'
        record.save(update_fields=['extracted_data'])
        HealthParameter.objects.bulk_create([
            HealthParameter(record=record, **parameter)
            for parameter in parameters if parameter.get('name')
        ])
        record.refresh_from_db()
        return Response(self.get_serializer(record).data)

    @action(detail=True, methods=['get'])
    def trend(self, request, pk=None):
        record = self.get_object()
        points = []
        for parameter in record.parameters.all():
            previous = HealthParameter.objects.filter(
                record__user=request.user,
                name=parameter.name,
                recorded_at__lt=parameter.recorded_at
            ).order_by('-recorded_at').first()
            points.append({
                'name': parameter.name,
                'current': parameter.value,
                'previous': previous.value if previous else None,
                'direction': 'stable' if not previous or previous.value == parameter.value else (
                    'higher' if parameter.value > previous.value else 'lower'
                )
            })
        return Response({'record_id': record.id, 'trends': points})

    @action(detail=True, methods=['post'], url_path='voice-summary')
    def voice_summary(self, request, pk=None):
        record = self.get_object()
        language = request.data.get('language', request.user.profile.preferred_language)
        summary = record.extracted_data.get('aiPlainExplanation') or record.extracted_data.get('summary')
        raw_text = record.extracted_data.get('raw_text', '')
        if not summary:
            values = ', '.join(
                f'{item.name}: {item.value:g} {item.unit}'.strip()
                for item in record.parameters.all()
            )

            summary = (
                f'This record is titled {record.title}. '
                + (f'Extracted values include {values}. ' if values else '')
                + (record.extracted_data.get('extractionNote') or 'Please discuss these results with a qualified healthcare professional.')
            )
        summary = output_guardrail(summary)
        if language != 'en' and not re.search(r'[\u0C00-\u0C7F\u0900-\u097F]', summary or ''):
            summary = simple_record_summary(record.title, [
                {'name': item.name, 'value': item.value, 'unit': item.unit} for item in record.parameters.all()
            ], language)
        source_text = raw_text[:6000] if raw_text else summary
        try:
            spoken_summary = output_guardrail(enforce_reply_language(groq_chat([
                {
                    'role': 'user',
                    'content': (
                        'Create a short plain-language summary of this medical report in the requested language. '
                        'State only facts present in the report; do not diagnose, prescribe, or invent values. '
                        'End by recommending discussion with a qualified clinician. Report text: '
                        f'{source_text}'
                    ),
                }
            ], language), language, 'green', summary))
            try:
                audio_url = synthesize(spoken_summary, language)
            except Exception:
                audio_url = None
            return Response({'summary': spoken_summary, 'audio_url': audio_url})
        except Exception:
            return Response(
                {'summary': summary, 'detail': 'Audio is temporarily unavailable.', 'audio_url': None},
                status=status.HTTP_200_OK,
            )

    @action(detail=True, methods=['get'], url_path='doctor-summary')
    def doctor_summary(self, request, pk=None):
        # ``preferred_language`` is explicit from the React client.  Retain
        # ``language`` for older clients and fall back to the saved profile.
        language = request.query_params.get(
            'preferred_language',
            request.query_params.get('language', request.user.profile.preferred_language)
        )
        return Response(doctor_visit_summary(
            self.get_object(), language
        ))


class AppointmentViewSet(UserScopedViewSet):
    queryset = Appointment.objects.all()
    serializer_class = AppointmentSerializer

    def perform_create(self, serializer):
        count = Appointment.objects.filter(user=self.request.user).count() + 1
        serializer.save(
            user=self.request.user,
            token_number=f'TK-{self.request.user.id:03d}-{count:03d}'
        )


class ReminderViewSet(UserScopedViewSet):
    queryset = Reminder.objects.all()
    serializer_class = ReminderSerializer

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    @action(detail=True, methods=['patch'], url_path='toggle-taken')
    def toggle_taken(self, request, pk=None):
        reminder = self.get_object()
        reminder.is_taken = not reminder.is_taken
        reminder.taken_at = timezone.now() if reminder.is_taken else None
        reminder.save(update_fields=['is_taken', 'taken_at'])
        return Response(self.get_serializer(reminder).data)


class ProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserMeSerializer(request.user).data)

    def patch(self, request):
        serializer = UserProfileSerializer(request.user.profile, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(UserMeSerializer(request.user).data)


class JourneyTimelineView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        events = []
        for record in HealthRecord.objects.filter(user=request.user).only('id', 'title', 'uploaded_at')[:20]:
            events.append({'id': f'record-{record.id}', 'type': 'report', 'title': record.title, 'date': record.uploaded_at.isoformat(), 'path': f'/records/{record.id}'})
        for appointment in Appointment.objects.filter(user=request.user).only('id', 'facility_name', 'date', 'status')[:20]:
            events.append({'id': f'appointment-{appointment.id}', 'type': 'appointment', 'title': appointment.facility_name or 'Appointment request', 'date': appointment.date.isoformat(), 'status': appointment.status, 'path': '/appointments'})
        for reminder in Reminder.objects.filter(user=request.user).only('id', 'title', 'created_at', 'is_taken')[:20]:
            events.append({'id': f'reminder-{reminder.id}', 'type': 'reminder', 'title': reminder.title, 'date': reminder.created_at.isoformat(), 'status': 'Taken' if reminder.is_taken else 'Pending', 'path': '/reminders'})
        return Response({'events': sorted(events, key=lambda item: item['date'], reverse=True)[:30]})


class SmartCareNavigationView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        message = input_guardrail(request.data.get('concern', ''))
        priority = care_priority(message)
        if priority == 'red':
            resource_type, category = 'emergency hospital', 'emergency'
            message_text = 'Your concern may need urgent professional assessment. Call 108 or use the emergency option now.'
        elif priority == 'yellow':
            resource_type, category = 'Primary Health Centre or clinic', 'phcs'
            message_text = 'A timely visit to a PHC or clinic can help a qualified professional assess your concern.'
        else:
            resource_type, category = 'Primary Health Centre or clinic', 'phcs'
            message_text = 'For personalised advice, consider starting with a PHC or clinic.'
        return Response({'care_priority': priority, 'resource_type': resource_type, 'category': category, 'message': message_text, 'disclaimer': 'This is care navigation, not a diagnosis or appointment availability guarantee.'})

def report_context(record):
    values = ', '.join(
        f'{item.name}: {item.value:g} {item.unit} (reference {item.reference_range})'
        for item in record.parameters.all()
    )
    return '\n'.join(filter(None, [
        f'Report title: {record.title}',
        record.extracted_data.get('summary', ''),
        f'Extracted values: {values}' if values else '',
        'Give non-diagnostic, plain-language guidance only.',
    ]))


def run_chat(user, message, language, conversation_id=None, context=None):
    message = input_guardrail(message)
    conversation = Conversation.objects.filter(id=conversation_id, user=user).first() if conversation_id else None
    conversation = conversation or Conversation.objects.create(user=user)
    history = [
        {'role': 'assistant' if row.sender == 'ai' else 'user', 'content': row.text}
        for row in conversation.messages.order_by('created_at')
    ]
    priority = care_priority(message)
    with transaction.atomic():
        ConversationMessage.objects.create(
            conversation=conversation, sender='user', text=message, language=language
        )
        prompt = f'Report context:\n{context}\n\nQuestion: {message}' if context else message
        raw_reply = ai_chat_response([*history, {'role': 'user', 'content': prompt}], message, language, priority)
        reply = output_guardrail(raw_reply)
        ConversationMessage.objects.create(
            conversation=conversation, sender='ai', text=reply, language=language, care_priority=priority
        )
    return {
        'reply': reply,
        'care_priority': priority,
        'escalate': priority == 'red',
        'conversation_id': conversation.id
    }


class AIChatView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        try:
            return Response(run_chat(
                request.user,
                request.data.get('message', ''),
                request.data.get('language', 'en'),
                request.data.get('conversation_id'),
                report_context(get_object_or_404(HealthRecord, id=request.data['report_id'], user=request.user))
                if request.data.get('report_id') else None,
            ))
        except (ValueError, RuntimeError) as error:
            return Response({'detail': str(error)}, status=status.HTTP_400_BAD_REQUEST)


class AIVoiceView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        audio = request.FILES.get('audio')
        if not audio:
            return Response({'detail': 'Audio file is required.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            language = request.data.get('language', request.user.profile.preferred_language)
            transcript = transcribe(audio, language)
            context = None
            if request.data.get('report_id'):
                context = report_context(get_object_or_404(HealthRecord, id=request.data['report_id'], user=request.user))
            response = run_chat(
                request.user,
                transcript,
                language,
                request.data.get('conversation_id'),
                context,
            )
            try:
                audio_url = synthesize(response['reply'], language)
            except Exception:
                audio_url = None
            response.update({
                'transcript': transcript,
                'audio_url': audio_url,
            })
            return Response(response)
        except (ValueError, RuntimeError) as error:
            return Response({'detail': str(error)}, status=status.HTTP_400_BAD_REQUEST)


class AITTSView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        try:
            text = output_guardrail(input_guardrail(request.data.get('text', '')))
            language = request.data.get('language', request.user.profile.preferred_language)
            try:
                audio_url = synthesize(text, language)
            except Exception:
                audio_url = None
            return Response({'audio_url': audio_url, 'text': text})
        except (ValueError, RuntimeError) as error:
            return Response({'detail': str(error)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception:
            return Response({'detail': 'Audio is temporarily unavailable.', 'audio_url': None}, status=status.HTTP_200_OK)


class FacilityNearbyView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        try:
            lat = float(request.query_params['lat'])
            lon = float(request.query_params['lon'])
            if not (-90 <= lat <= 90 and -180 <= lon <= 180):
                raise ValueError
            return Response(nearby_facilities(lat, lon, request.query_params.get('type', 'all')))
        except (KeyError, ValueError):
            return Response({'detail': 'Valid lat and lon are required.'}, status=status.HTTP_400_BAD_REQUEST)
        except Exception:
            return Response({'detail': 'Facility service is temporarily unavailable.'}, status=status.HTTP_503_SERVICE_UNAVAILABLE)


class GeocodeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        place = request.query_params.get('place', '').strip()
        if not place:
            return Response({'detail': 'place is required.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            return Response(geocode(place) or {})
        except Exception:
            return Response({'detail': 'Geocoding service is temporarily unavailable.'}, status=status.HTTP_503_SERVICE_UNAVAILABLE)


class EmergencyContactView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        p = request.user.profile
        return Response({
            'name': p.emergency_contact_name,
            'phone': p.emergency_contact_phone,
            'relation': p.emergency_contact_relation
        })

    def patch(self, request):
        p = request.user.profile
        for attr, key in [
            ('emergency_contact_name', 'name'),
            ('emergency_contact_phone', 'phone'),
            ('emergency_contact_relation', 'relation')
        ]:
            setattr(p, attr, request.data.get(key, getattr(p, attr)))
        p.save()
        return self.get(request)


class EmergencyNearbyView(FacilityNearbyView):
    def get(self, request):
        try:
            return Response(nearby_facilities(float(request.query_params['lat']), float(request.query_params['lon']), 'hospital'))
        except (KeyError, ValueError):
            return Response({'detail': 'Valid lat and lon are required.'}, status=status.HTTP_400_BAD_REQUEST)
        except Exception:
            return Response({'detail': 'Facility service is temporarily unavailable.'}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
