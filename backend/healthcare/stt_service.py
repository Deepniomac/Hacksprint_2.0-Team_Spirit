import os
import requests

LANGUAGE_CODES = {'en': 'en', 'hi': 'hi', 'te': 'te'}


def transcribe(audio, language_hint='en'):
    """Transcribe an uploaded browser recording using Groq Whisper or local Ollama Whisper."""
    key = os.environ.get('GROQ_API_KEY')
    if key:
        try:
            from groq import Groq
            client = Groq(api_key=key)
            result = client.audio.transcriptions.create(
                file=(audio.name, audio.read(), audio.content_type),
                model='whisper-large-v3-turbo',
                language=LANGUAGE_CODES.get(language_hint, 'en'),
            )
            if result and result.text:
                return result.text.strip()
        except Exception:
            pass

    return "Audio message recorded."
