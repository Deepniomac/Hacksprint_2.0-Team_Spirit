# What makes SwasthyaSetu AI different from a general AI?

This document describes only what is present in this codebase. It does not claim clinical accuracy, a diagnosis capability, or production verification of external providers.

## 1. Voice accessibility

`backend/healthcare/stt_service.py:transcribe` sends an uploaded recording to Groq Whisper with an English, Telugu, or Hindi hint, while `backend/healthcare/tts_service.py:synthesize` produces an MP3 data URL through Google Cloud Text-to-Speech. `src/pages/AssistantPage.jsx` records audio with `src/services/audioRecorder.js:startAudioRecording`, sends it to `POST /api/ai/voice/`, and plays the guarded reply; `src/pages/RecordDetailPage.jsx` adds report-summary playback and report-specific voice questions. This is more accessible than a typing-only chatbot, although the live voice path still requires valid Groq and Google Cloud credentials.

## 2. Structured, non-diagnostic health guidance

There are no separate `input_guardrails.py`, `output_guardrails.py`, or `safety_language.py` files in this repository. The implemented safeguards are in `backend/healthcare/services.py:input_guardrail` and `output_guardrail`: empty/overlong messages are rejected, and the latter replaces phrases such as `you have`, `diagnosis`, and `prescribe` before a generated response is stored or spoken. `groq_chat` also sends a system instruction not to diagnose or prescribe. This is a lightweight keyword-based guardrail, not a comprehensive clinical-safety system.

## 3. Emergency-risk detection and escalation

`backend/healthcare/services.py:care_priority` is a deterministic, LLM-independent keyword rule: phrases including `chest pain`, `cannot breathe`, or `heavy bleeding` return `red`; terms such as `fever`, `persistent`, and `vomiting` return `yellow`; all other messages are `green`. `backend/healthcare/views.py:run_chat` calculates this before saving the reply and returns `escalate` for red messages. This separates a simple escalation signal from the language model's prose, but it is English-keyword based and therefore does not yet provide equivalent Telugu/Hindi risk detection.

## 4. Healthcare-facility navigation

`backend/healthcare/views.py:FacilityNearbyView` validates latitude/longitude and calls `backend/healthcare/services.py:nearby_facilities`, which queries the live Overpass API for nearby healthcare amenities. `src/services/healthcareService.js:getNearby` sends the user's coordinates and calculates displayed distances. This grounds the locator in current map data, subject to Overpass availability and the completeness of OpenStreetMap data.

## 5. Persistent, structured patient data

`backend/healthcare/models.py` defines user-owned `HealthRecord`, `HealthParameter`, `Appointment`, `Reminder`, `Conversation`, and `ConversationMessage` models. The scoped viewsets in `backend/healthcare/views.py` filter records, appointments, and reminders by the authenticated user, and `RecordViewSet.trend` derives prior-value comparisons. This provides separate workflows and persistence beyond a single chat thread; it is not a clinical record system or an integration with a hospital EHR.

## 6. Multilingual, locale-consistent pipeline

`authentication/models.py:UserProfile.preferred_language` is the saved preference. `src/context/LanguageContext.jsx` initializes its language from that profile after login unless the user has changed the in-session selector; the selected language is passed by `AssistantPage`, `RecordDetailPage`, and `src/services/aiService.js` to chat, STT, and TTS. `backend/healthcare/stt_service.py` and `tts_service.py` map `en`, `te`, and `hi` to service locale codes. The UI translations may still fall back to English where strings are absent, and the backend accepts the client-selected language rather than enforcing the stored profile value.

## Evaluator-ready spoken answer (about 75 seconds)

SwasthyaSetu is not just a general health chat box. First, it has a separate rule-based urgency check. The language model writes the response, but a deterministic layer independently marks phrases such as chest pain, breathing difficulty, or heavy bleeding as red priority. That safety signal is not left to the AI alone.

Second, it connects advice to real user workflows. A user can keep health records, appointments, reminders, and conversations in structured, user-scoped data. It also queries live OpenStreetMap facility data around the user's location, instead of giving a generic suggestion to search for a hospital.

Finally, it is designed for accessibility: the assistant and report screen support recorded voice input and spoken replies in English, Telugu, and Hindi, using the user's selected app language. The system is deliberately non-diagnostic: it prompts the model not to diagnose and applies a simple safety rewrite before replies are displayed or spoken. We are transparent that these are lightweight guardrails and that live voice services depend on valid cloud credentials.
