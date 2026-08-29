# SwasthyaSetu AI

SwasthyaSetu AI is a multilingual rural-healthcare assistance platform for India. It helps people store and understand medical reports, ask safe health questions, find nearby care, manage appointments and reminders, and prepare concise talking points for a doctor visit.

> This application provides health information and navigation support only. It is not a diagnosis, prescription, or emergency service. For emergencies in India, call **108**.

## Highlights

- English, Telugu, and Hindi interface and AI-response support
- Report upload, OCR/PDF extraction, structured health values, and trend history
- Doctor-visit summaries in clear bullet points, with report names, values, units, and dates preserved exactly
- Chat and voice questions with clinical safety guardrails and emergency escalation
- Global Audio ON/OFF control with browser text-to-speech language matching (`en-IN`, `te-IN`, `hi-IN`)
- Nearby hospitals/clinics, healthcare navigation, emergency contacts, appointments, and medicine reminders
- JWT authentication and user-scoped health records

## Tech stack

| Area | Technology |
| --- | --- |
| Frontend | React 19, Vite, Tailwind CSS, React Router, Axios |
| Backend | Django, Django REST Framework, SimpleJWT |
| AI / voice | Groq with local/fallback guidance, Google Cloud TTS (optional), Web Speech API |
| Report extraction | PyMuPDF, pypdf, Pillow, pytesseract |
| Data | SQLite by default; PostgreSQL supported |

## Run locally

### 1. Frontend

```bash
npm install
npm run dev
```

The Vite app runs on its displayed local URL. It sends API requests to `/api` by default.

### 2. Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy ..\.env.example .env
python manage.py migrate
python manage.py runserver
```

On macOS/Linux, activate the environment with `source .venv/bin/activate` and copy the environment file with `cp ../.env.example .env`.

For local development with separate Vite and Django servers, set `VITE_API_BASE_URL=http://127.0.0.1:8000/api` in a root `.env` file, then restart Vite.

## Environment configuration

Use [`.env.example`](.env.example) as the template. Important variables include:

- `DJANGO_SECRET_KEY` — replace in deployed environments.
- `DJANGO_DEBUG` and `DJANGO_ALLOWED_HOSTS` — deployment settings.
- `DB_ENGINE` — use `sqlite` (default) or `postgres`.
- `GROQ_API_KEY` — optional cloud AI responses; safe built-in multilingual fallbacks remain available without it.
- `GOOGLE_APPLICATION_CREDENTIALS` — optional Google Cloud text-to-speech credentials.
- `TESSERACT_CMD` — optional path to the local Tesseract executable for OCR.

Never commit a real `.env` file or service-account key.

## Key API routes

All application routes below are prefixed with `/api/` unless noted.

| Route | Purpose |
| --- | --- |
| `/auth/register/`, `/auth/login/`, `/auth/refresh/` | Authentication |
| `/profile/` | Patient profile and preferred language |
| `/records/` | Upload, list, view, and delete medical records |
| `/records/:id/doctor-summary/?preferred_language=en\|te\|hi` | Localized doctor-visit bullet summary |
| `/records/:id/voice-summary/` | Readable report summary and optional generated audio |
| `/ai/chat/`, `/ai/voice/`, `/ai/tts/` | Text chat, voice chat, and speech generation |
| `/healthcare/nearby/`, `/healthcare/navigate/` | Nearby-care discovery and guidance |
| `/appointments/`, `/reminders/`, `/journey/` | Care planning and history |
| `/emergency/contact/`, `/emergency/nearby/` | Emergency contact and care support |

## Verification

```bash
cmd /c npm run build
python backend/manage.py test healthcare
```

For multilingual verification, select Telugu or Hindi, generate a doctor summary, and confirm that its headings and questions use only the selected language while medical parameter names, numbers, units, and report values are unchanged. Turn Audio ON to hear responses in the selected language; Audio OFF immediately cancels active speech.

## Repository layout

```text
src/        React UI, pages, contexts, and API/voice services
backend/    Django project, REST API, healthcare services, and tests
public/     Static frontend assets
```
