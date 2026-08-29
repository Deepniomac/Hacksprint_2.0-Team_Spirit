from django.contrib.auth.models import User
from datetime import timedelta
from django.core.files.uploadedfile import SimpleUploadedFile
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken
from unittest.mock import patch
from .models import HealthParameter, HealthRecord
from .services import care_priority, enforce_reply_language, input_guardrail, output_guardrail, simple_record_summary


class UserScopedHealthcareTests(APITestCase):
    def setUp(self):
        self.first_user = User.objects.create_user('first', email='first@example.com', password='safe-password-123')
        self.second_user = User.objects.create_user('second', email='second@example.com', password='safe-password-123')

    def authenticate(self, user):
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {RefreshToken.for_user(user).access_token}')

    def test_records_are_scoped_to_the_authenticated_user(self):
        self.authenticate(self.first_user)
        created = self.client.post(
            '/api/records/',
            {'title': 'Private blood result', 'category': 'bloodTest'},
            format='json',
        )
        self.assertEqual(created.status_code, status.HTTP_201_CREATED)

        self.authenticate(self.second_user)
        listing = self.client.get('/api/records/')
        self.assertEqual(listing.status_code, status.HTTP_200_OK)
        self.assertEqual(listing.data, [])

        inaccessible = self.client.get(f'/api/records/{created.data["id"]}/')
        self.assertEqual(inaccessible.status_code, status.HTTP_404_NOT_FOUND)

    def test_appointments_are_scoped_to_the_authenticated_user(self):
        self.authenticate(self.first_user)
        created = self.client.post(
            '/api/appointments/',
            {
                'facility_id': 'fac_1',
                'facility_name': 'Tekkali Area Hospital',
                'department': 'General Medicine',
                'time': '10:00 AM',
                'reason': 'Regular health checkup',
            },
            format='json',
        )
        self.assertEqual(created.status_code, status.HTTP_201_CREATED)
        self.assertTrue(created.data['token_number'])

        self.authenticate(self.second_user)
        listing = self.client.get('/api/appointments/')
        self.assertEqual(listing.status_code, status.HTTP_200_OK)
        self.assertEqual(listing.data, [])

        inaccessible = self.client.patch(f'/api/appointments/{created.data["id"]}/', {'status': 'Cancelled'}, format='json')
        self.assertEqual(inaccessible.status_code, status.HTTP_404_NOT_FOUND)

    def test_reminders_are_scoped_to_the_authenticated_user(self):
        self.authenticate(self.first_user)
        created = self.client.post(
            '/api/reminders/',
            {
                'title': 'Metformin 500mg',
                'type': 'medicine',
                'time': '08:00 AM',
                'frequency': 'Daily',
                'notes': 'After breakfast',
            },
            format='json',
        )
        self.assertEqual(created.status_code, status.HTTP_201_CREATED)
        self.assertFalse(created.data['is_taken'])

        # Toggle taken
        toggled = self.client.patch(f'/api/reminders/{created.data["id"]}/toggle-taken/')
        self.assertEqual(toggled.status_code, status.HTTP_200_OK)
        self.assertTrue(toggled.data['is_taken'])

        # Verify second user cannot see or modify
        self.authenticate(self.second_user)
        listing = self.client.get('/api/reminders/')
        self.assertEqual(listing.status_code, status.HTTP_200_OK)
        self.assertEqual(listing.data, [])

        inaccessible = self.client.patch(f'/api/reminders/{created.data["id"]}/toggle-taken/')
        self.assertEqual(inaccessible.status_code, status.HTTP_404_NOT_FOUND)

    def test_care_priority_rules(self):
        # Red flags: chest pain, breathing difficulty, severe bleeding, unconscious
        self.assertEqual(care_priority('I have acute chest pain and breathing difficulty'), 'red')
        self.assertEqual(care_priority('The patient is unconscious after a fall'), 'red')
        self.assertEqual(care_priority('Heavy bleeding from leg injury'), 'red')

        # Yellow flags: fever, persistent, worsening
        self.assertEqual(care_priority('I have had high fever and vomiting for 2 days'), 'yellow')
        self.assertEqual(care_priority('Persistent pain for 3 days'), 'yellow')

        # Green: routine / self-care questions
        self.assertEqual(care_priority('When should I take my daily multivitamin?'), 'green')
        self.assertEqual(care_priority('How do I maintain good blood pressure?'), 'green')

    def test_guardrails(self):
        with self.assertRaises(ValueError):
            input_guardrail('')

        cleaned = input_guardrail('  My throat feels dry  ')
        self.assertEqual(cleaned, 'My throat feels dry')

        raw_llm = 'You have acute bronchitis. I prescribe amoxicillin 500mg.'
        safe = output_guardrail(raw_llm)
        self.assertNotIn('You have acute bronchitis', safe)
        self.assertNotIn('prescribe', safe.lower())

    def test_telugu_and_hindi_fallbacks_use_the_requested_unicode_script(self):
        telugu = enforce_reply_language('English provider reply', 'te', 'green')
        hindi = enforce_reply_language('English provider reply', 'hi', 'green')
        self.assertRegex(telugu, r'[\u0C00-\u0C7F]')
        self.assertRegex(hindi, r'[\u0900-\u097F]')
        summary = simple_record_summary('Lab', [{'name': 'Hemoglobin', 'value': 11.5, 'unit': 'g/dL'}], 'te')
        self.assertIn('11.5 g/dL', summary)

        doctor_summary = __import__('healthcare.services', fromlist=['doctor_visit_summary']).doctor_visit_summary(
            type('R', (), {'title': 'Lab', 'parameters': [{'name': 'Hemoglobin', 'value': 11.5, 'unit': 'g/dL'}]})(),
            'te'
        )
        self.assertRegex(doctor_summary['summary'], r'[\u0C00-\u0C7F]')
        self.assertRegex(doctor_summary['disclaimer'], r'[\u0C00-\u0C7F]')

    def test_mixed_provider_reply_is_replaced_with_selected_language(self):
        reply = enforce_reply_language('మీ ఆరోగ్యం బాగుంది. Can you see a doctor?', 'te', 'green')
        self.assertNotIn('Can you see a doctor', reply)
        self.assertRegex(reply, r'[\u0C00-\u0C7F]')

        reply = enforce_reply_language('आप ठीक हैं। Please see a doctor.', 'hi', 'green')
        self.assertNotIn('Please see a doctor', reply)
        self.assertRegex(reply, r'[\u0900-\u097F]')

    def test_doctor_summary_honors_preferred_language_and_preserves_values(self):
        self.authenticate(self.first_user)
        record = HealthRecord.objects.create(user=self.first_user, title='Lab report')
        HealthParameter.objects.create(
            record=record, name='Hemoglobin', value=11.5, unit='g/dL', recorded_at=timezone.localdate()
        )

        response = self.client.get(f'/api/records/{record.id}/doctor-summary/?preferred_language=te')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertRegex(response.data['sections'][0]['heading'], r'[\u0C00-\u0C7F]')
        self.assertRegex(response.data['disclaimer'], r'[\u0C00-\u0C7F]')
        self.assertIn('Hemoglobin: 11.5 g/dL', response.data['sections'][1]['items'])

    def test_emergency_contacts_flow(self):
        self.authenticate(self.first_user)
        patched = self.client.patch(
            '/api/emergency/contact/',
            {'name': 'Ramesh Kumar', 'phone': '9876543210', 'relation': 'Brother'},
            format='json',
        )
        self.assertEqual(patched.status_code, status.HTTP_200_OK)
        self.assertEqual(patched.data['name'], 'Ramesh Kumar')
        self.assertEqual(patched.data['phone'], '9876543210')
        self.assertEqual(patched.data['relation'], 'Brother')

        # Check get endpoint
        get_res = self.client.get('/api/emergency/contact/')
        self.assertEqual(get_res.status_code, status.HTTP_200_OK)
        self.assertEqual(get_res.data['name'], 'Ramesh Kumar')

    def test_profile_appointments_and_reminders_persist(self):
        self.authenticate(self.first_user)
        profile = self.client.patch('/api/profile/', {'village': 'Tekkali', 'preferredLanguage': 'te'}, format='json')
        self.assertEqual(profile.status_code, status.HTTP_200_OK)
        self.assertEqual(profile.data['profile']['village'], 'Tekkali')
        self.assertEqual(profile.data['profile']['preferredLanguage'], 'te')

        appointment = self.client.post('/api/appointments/', {'facilityName': 'Area Hospital'}, format='json')
        self.assertEqual(appointment.status_code, status.HTTP_201_CREATED)
        changed = self.client.patch(f'/api/appointments/{appointment.data["id"]}/', {'status': 'Confirmed'}, format='json')
        self.assertEqual(changed.status_code, status.HTTP_200_OK)
        self.assertEqual(changed.data['status'], 'Confirmed')

        reminder = self.client.post('/api/reminders/', {'medicineName': 'Vitamin D', 'time': '09:00'}, format='json')
        self.assertEqual(reminder.status_code, status.HTTP_201_CREATED)
        deleted = self.client.delete(f'/api/reminders/{reminder.data["id"]}/')
        self.assertEqual(deleted.status_code, status.HTTP_204_NO_CONTENT)
        self.assertEqual(self.client.get('/api/reminders/').data, [])

    def test_journey_and_care_navigation_are_authenticated_and_user_scoped(self):
        self.authenticate(self.first_user)
        HealthRecord.objects.create(user=self.first_user, title='Private report')
        journey = self.client.get('/api/journey/')
        self.assertEqual(journey.status_code, status.HTTP_200_OK)
        self.assertEqual(journey.data['events'][0]['title'], 'Private report')
        navigation = self.client.post('/api/healthcare/navigate/', {'concern': 'I have a fever'}, format='json')
        self.assertEqual(navigation.status_code, status.HTTP_200_OK)
        self.assertEqual(navigation.data['category'], 'phcs')
        self.authenticate(self.second_user)
        self.assertEqual(self.client.get('/api/journey/').data['events'], [])

    @patch('healthcare.views.groq_chat', return_value='Please seek urgent assessment.')
    def test_ai_chat_returns_guarded_reply_and_red_escalation(self, _groq_chat):
        self.authenticate(self.first_user)
        red = self.client.post('/api/ai/chat/', {'message': 'I have severe chest pain and difficulty breathing', 'language': 'en'}, format='json')
        self.assertEqual(red.status_code, status.HTTP_200_OK)
        self.assertEqual(red.data['care_priority'], 'red')
        self.assertTrue(red.data['escalate'])
        self.assertTrue(red.data['conversation_id'])
        self.assertEqual(self.client.post('/api/ai/chat/', {'message': ''}, format='json').status_code, status.HTTP_400_BAD_REQUEST)

    @patch('healthcare.views.ai_chat_response', return_value='This may need assessment by a clinician.')
    def test_ai_chat_falls_back_when_provider_is_unavailable(self, _chat):
        self.authenticate(self.first_user)
        response = self.client.post('/api/ai/chat/', {'message': 'I have a fever', 'language': 'en'}, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['care_priority'], 'yellow')
        self.assertIn('assessment', response.data['reply'].lower())

    @patch('healthcare.views.ai_chat_response', return_value='Safe guidance only.')
    def test_chat_passes_english_telugu_and_hindi_to_the_ai_service(self, chat):
        self.authenticate(self.first_user)
        for language in ('en', 'te', 'hi'):
            response = self.client.post('/api/ai/chat/', {'message': 'I have a fever', 'language': language}, format='json')
            self.assertEqual(response.status_code, status.HTTP_200_OK)
            self.assertEqual(chat.call_args.args[2], language)

    @patch('healthcare.views.ai_chat_response', return_value='Plain-language summary')
    @patch('healthcare.views.synthesize', return_value='data:audio/mpeg;base64,test')
    def test_record_voice_summary_uses_requested_language(self, synthesize, _chat):
        self.authenticate(self.first_user)
        record = HealthRecord.objects.create(
            user=self.first_user,
            title='Blood report',
            extracted_data={'summary': 'Please discuss this result with your local clinician.'},
        )
        for language in ('en', 'te', 'hi'):
            response = self.client.post(
                f'/api/records/{record.id}/voice-summary/', {'language': language}, format='json'
            )
            self.assertEqual(response.status_code, status.HTTP_200_OK)
            self.assertEqual(response.data['audio_url'], 'data:audio/mpeg;base64,test')
            self.assertEqual(synthesize.call_args.args[1], language)

    @patch('healthcare.views.synthesize', return_value='data:audio/mpeg;base64,test')
    @patch('healthcare.views.ai_chat_response', return_value='This may need assessment by a clinician.')
    @patch('healthcare.views.transcribe', return_value='Is this normal?')
    def test_voice_pipeline_uses_language_and_report_context(self, transcribe, _chat, synthesize):
        self.authenticate(self.first_user)
        record = HealthRecord.objects.create(user=self.first_user, title='Blood report')
        HealthParameter.objects.create(record=record, name='Hemoglobin', value=11.5, unit='g/dL', recorded_at=timezone.localdate())
        for language in ('en', 'te', 'hi'):
            audio = SimpleUploadedFile('question.webm', b'audio', content_type='audio/webm')
            response = self.client.post('/api/ai/voice/', {'audio': audio, 'language': language, 'report_id': record.id}, format='multipart')
            self.assertEqual(response.status_code, status.HTTP_200_OK)
            self.assertEqual(transcribe.call_args.args[1], language)
            self.assertEqual(synthesize.call_args.args[1], language)

    @patch('healthcare.views.ai_chat_response', return_value='This may need assessment by a clinician.')
    @patch('healthcare.views.transcribe', return_value='Is this normal?')
    @patch('healthcare.views.synthesize', return_value=None)
    def test_voice_pipeline_keeps_text_reply_when_tts_is_unavailable(self, synthesize, transcribe, _chat):
        self.authenticate(self.first_user)
        audio = SimpleUploadedFile('question.webm', b'audio', content_type='audio/webm')
        response = self.client.post('/api/ai/voice/', {'audio': audio, 'language': 'te'}, format='multipart')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['transcript'], 'Is this normal?')
        self.assertEqual(response.data['reply'], 'This may need assessment by a clinician.')
        self.assertIn('audio_url', response.data)
        self.assertIsNone(response.data['audio_url'])

    @patch('healthcare.views.geocode', return_value={'lat': 18.6, 'lng': 84.2, 'displayName': 'Tekkali'})
    @patch('healthcare.views.nearby_facilities', return_value=[{'id': 'osm_1', 'name': 'Area Hospital'}])
    def test_external_healthcare_endpoints_and_validation(self, _nearby, _geocode):
        self.authenticate(self.first_user)
        nearby = self.client.get('/api/healthcare/nearby/?lat=18.6&lon=84.2&type=hospital')
        self.assertEqual(nearby.status_code, status.HTTP_200_OK)
        self.assertEqual(nearby.data[0]['name'], 'Area Hospital')
        self.assertEqual(self.client.get('/api/healthcare/nearby/?lat=100&lon=84.2').status_code, status.HTTP_400_BAD_REQUEST)
        geocoded = self.client.get('/api/healthcare/geocode/?place=Tekkali')
        self.assertEqual(geocoded.status_code, status.HTTP_200_OK)
        self.assertEqual(geocoded.data['lat'], 18.6)
        self.assertEqual(self.client.get('/api/healthcare/geocode/').status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(self.client.get('/api/emergency/nearby/?lat=18.6&lon=84.2').status_code, status.HTTP_200_OK)

    @patch('healthcare.views.extract_record')
    def test_record_upload_and_trend_are_user_scoped(self, extract):
        extract.return_value = ('Hemoglobin: 13.2', [{'name': 'Hemoglobin (Hb)', 'value': 13.2, 'unit': 'g/dL', 'reference_range': '12 - 15', 'recorded_at': timezone.localdate()}])
        self.authenticate(self.first_user)
        upload = SimpleUploadedFile('report.png', b'not-a-real-image', content_type='image/png')
        response = self.client.post('/api/records/', {'title': 'Blood report', 'category': 'bloodTest', 'file': upload}, format='multipart')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['extractedBiomarkers'][0]['value'], 13.2)
        record = HealthRecord.objects.get(pk=response.data['id'])
        HealthParameter.objects.create(record=record, name='Hemoglobin (Hb)', value=12.0, unit='g/dL', recorded_at=timezone.localdate() - timedelta(days=1))
        trend = self.client.get(f'/api/records/{record.id}/trend/')
        self.assertEqual(trend.status_code, status.HTTP_200_OK)
        self.assertTrue(trend.data['trends'])

    @patch('healthcare.views.extract_record', return_value=('', []))
    def test_uploaded_record_always_has_a_safe_summary_and_doctor_aid(self, _extract):
        self.authenticate(self.first_user)
        upload = SimpleUploadedFile('report.png', b'not-a-real-image', content_type='image/png')
        response = self.client.post('/api/records/', {'title': 'Village report', 'file': upload}, format='multipart')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn('not a diagnosis', response.data['summary'].lower())
        doctor_aid = self.client.get(f'/api/records/{response.data["id"]}/doctor-summary/?language=en')
        self.assertEqual(doctor_aid.status_code, status.HTTP_200_OK)
        self.assertIn('discussion aid', doctor_aid.data['disclaimer'].lower())
from django.contrib.auth.models import User
from rest_framework import status
from rest_framework.test import APITestCase


class RecordApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='patient', password='safe-password-123')
        self.client.force_authenticate(self.user)

    def test_manual_record_keeps_biomarkers_and_metadata(self):
        response = self.client.post('/api/records/', {
            'title': 'Village PHC blood test',
            'category': 'bloodTest',
            'provider': 'Tekkali PHC Lab',
            'summary': 'Routine screening',
            'extractedBiomarkers': [{
                'parameter': 'Hemoglobin (Hb)',
                'value': 11.5,
                'unit': 'g/dL',
                'referenceRange': '12.0 - 15.5 g/dL',
            }],
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['provider'], 'Tekkali PHC Lab')
        self.assertEqual(response.data['extractedBiomarkers'][0]['parameter'], 'Hemoglobin (Hb)')
        self.assertEqual(response.data['extractedBiomarkers'][0]['value'], 11.5)
