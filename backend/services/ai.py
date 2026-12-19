import json
from datetime import date

import requests
from django.conf import settings
from groq import Groq, NotFoundError

DEEPGRAM_LISTEN_URL = (
    "https://api.deepgram.com/v1/listen"
    "?model=nova-3&smart_format=true&punctuate=true&detect_language=true"
)

DEFAULT_CHAT_MODELS = [
    "llama-3.3-70b-versatile",
    "openai/gpt-oss-120b",
    "openai/gpt-oss-20b",
    "qwen/qwen3.8-27b",
]


def _get_groq_client() -> Groq:
    api_key = settings.GROQ_API_KEY
    if not api_key:
        raise ValueError("GROQ_API_KEY is not configured in environment variables.")
    return Groq(api_key=api_key)


def transcribe(audio_bytes: bytes, content_type: str = "audio/webm") -> str:
    """Transcribe raw audio bytes via Deepgram REST API (nova-3)."""
    api_key = getattr(settings, "DEEPGRAM_API_KEY", "").strip()
    if not api_key:
        raise ValueError("DEEPGRAM_API_KEY is not configured in environment variables.")

    resp = requests.post(
        DEEPGRAM_LISTEN_URL,
        headers={
            "Authorization": f"Token {api_key}",
            "Content-Type": content_type or "audio/webm",
        },
        data=audio_bytes,
        timeout=300,
    )
    if resp.status_code != 200:
        raise RuntimeError(f"Deepgram transcription failed ({resp.status_code}): {resp.text}")

    payload = resp.json()
    return payload["results"]["channels"][0]["alternatives"][0]["transcript"]


def extract_meeting_notes(content: str, today_date: str | None = None) -> dict:
    """Extract structured meeting notes and action items via Groq chat completions."""
    client = _get_groq_client()
    resolved_today = today_date or date.today().isoformat()

    system_prompt = (
        "You are MeetNote AI, an expert meeting assistant. "
        "Analyze the meeting notes and transcripts and return ONLY a valid JSON object "
        "with this exact schema:\n"
        "{\n"
        '  "summary": string,\n'
        '  "key_decisions": [string],\n'
        '  "open_questions": [string],\n'
        '  "tasks": [\n'
        "    {\n"
        '      "title": string,\n'
        '      "owner": string or null,\n'
        '      "deadline": "YYYY-MM-DD" or null,\n'
        '      "status": "todo"\n'
        "    }\n"
        "  ]\n"
        "}\n\n"
        f"Today's date is {resolved_today}.\n"
        "Rules:\n"
        "- Only extract an owner when a person/assignee is explicitly mentioned; otherwise use null.\n"
        "- Only extract a deadline when a date or timeframe is explicitly mentioned; "
        f"resolve relative dates (e.g., 'by Friday', 'tomorrow', 'next week') against {resolved_today} "
        "as YYYY-MM-DD; otherwise use null.\n"
        "- Never invent owners or deadlines.\n"
        '- Every extracted task must have "status": "todo".\n'
        "- Keep summary concise, key_decisions and open_questions as clean lists of strings."
    )

    configured_model = getattr(settings, "GROQ_CHAT_MODEL", "").strip()
    candidate_models = []
    for model_id in [configured_model, *DEFAULT_CHAT_MODELS]:
        if model_id and model_id not in candidate_models:
            candidate_models.append(model_id)

    completion = None
    last_not_found = None
    for model_id in candidate_models:
        try:
            completion = client.chat.completions.create(
                model=model_id,
                response_format={"type": "json_object"},
                temperature=0.1,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": content},
                ],
            )
            break
        except NotFoundError as exc:
            last_not_found = exc

    if completion is None:
        raise last_not_found

    raw_response = completion.choices[0].message.content or "{}"
    data = json.loads(raw_response)

    tasks = []
    for item in data.get("tasks", []) or []:
        if not isinstance(item, dict):
            continue
        title = str(item.get("title") or "").strip()
        if not title:
            continue
        owner = item.get("owner")
        owner = str(owner).strip() if owner else None
        deadline = item.get("deadline")
        deadline = str(deadline).strip() if deadline else None
        tasks.append(
            {
                "title": title,
                "owner": owner,
                "deadline": deadline,
                "status": "todo",
            }
        )

    return {
        "summary": str(data.get("summary") or "").strip(),
        "key_decisions": [str(d).strip() for d in (data.get("key_decisions") or []) if str(d).strip()],
        "open_questions": [str(q).strip() for q in (data.get("open_questions") or []) if str(q).strip()],
        "tasks": tasks,
    }
