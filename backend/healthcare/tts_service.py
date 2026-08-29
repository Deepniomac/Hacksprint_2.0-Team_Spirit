import base64
import os

LANGUAGE_CODES = {'en': 'en-IN', 'hi': 'hi-IN', 'te': 'te-IN'}


def synthesize(text, language):
    """Return guarded text as a playable MP3 data URL in the selected locale, or None if TTS cloud service is not configured."""
    try:
        cred_path = os.environ.get('GOOGLE_APPLICATION_CREDENTIALS')
        if not cred_path or not os.path.exists(cred_path):
            return None

        from google.cloud import texttospeech

        client = texttospeech.TextToSpeechClient()
        response = client.synthesize_speech(
            input=texttospeech.SynthesisInput(text=text[:500]),
            voice=texttospeech.VoiceSelectionParams(
                language_code=LANGUAGE_CODES.get(language, 'en-IN')
            ),
            audio_config=texttospeech.AudioConfig(
                audio_encoding=texttospeech.AudioEncoding.MP3
            ),
        )
        return 'data:audio/mpeg;base64,' + base64.b64encode(response.audio_content).decode()
    except Exception:
        return None
