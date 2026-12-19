from datetime import date

from django.db import transaction
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from django.utils.dateparse import parse_date

from meetings.models import AudioRecording, Meeting, MeetingNotes, Task, Transcript
from services import ai, s3_handler


class DBManager:
    """Data access layer wrapping Django ORM operations."""

    def list_meetings(self, query: str = ""):
        qs = Meeting.objects.annotate(
            task_count=Count("tasks"),
            completed_task_count=Count("tasks", filter=Q(tasks__status=Task.STATUS_COMPLETED)),
        ).order_by("-created_at")
        if query:
            qs = qs.filter(title__icontains=query.strip())
        return qs

    def get_meeting(self, meeting_id: int) -> Meeting:
        return get_object_or_404(
            Meeting.objects.prefetch_related("recordings", "transcripts", "tasks").select_related("notes"),
            pk=meeting_id,
        )

    def create_meeting(self, title: str, raw_text: str = "") -> Meeting:
        return Meeting.objects.create(
            title=(title or "").strip() or "Untitled Meeting",
            raw_text=raw_text or "",
        )

    def update_meeting(self, meeting_id: int, data: dict) -> Meeting:
        meeting = get_object_or_404(Meeting, pk=meeting_id)
        if "title" in data:
            meeting.title = (data["title"] or "").strip() or "Untitled Meeting"
        if "raw_text" in data:
            meeting.raw_text = data["raw_text"] if data["raw_text"] is not None else ""
        meeting.save()
        return self.get_meeting(meeting.id)

    def delete_meeting(self, meeting_id: int) -> None:
        meeting = get_object_or_404(Meeting, pk=meeting_id)
        meeting.delete()

    def get_recording(self, recording_id: int) -> AudioRecording:
        return get_object_or_404(AudioRecording, pk=recording_id)

    def create_recording(self, meeting: Meeting, file_key: str) -> AudioRecording:
        return AudioRecording.objects.create(meeting=meeting, file_key=file_key)

    def delete_recording(self, recording_id: int) -> None:
        recording = get_object_or_404(AudioRecording, pk=recording_id)
        recording.delete()

    def get_untranscribed_recordings(self, meeting: Meeting):
        return meeting.recordings.filter(transcripts__isnull=True).order_by("created_at")

    def create_transcript(self, meeting: Meeting, recording: AudioRecording | None, text: str) -> Transcript:
        return Transcript.objects.create(meeting=meeting, recording=recording, text=text)

    def upsert_notes(
        self,
        meeting: Meeting,
        summary: str,
        key_decisions: list[str],
        open_questions: list[str],
    ) -> MeetingNotes:
        notes, _ = MeetingNotes.objects.update_or_create(
            meeting=meeting,
            defaults={
                "summary": summary,
                "key_decisions": key_decisions,
                "open_questions": open_questions,
            },
        )
        return notes

    def replace_ai_tasks(self, meeting: Meeting, tasks_data: list[dict]) -> list[Task]:
        meeting.tasks.filter(is_ai_generated=True).delete()
        created = []
        for item in tasks_data:
            deadline_val = item.get("deadline")
            parsed_deadline = parse_date(deadline_val) if isinstance(deadline_val, str) and deadline_val else None
            created.append(
                Task(
                    meeting=meeting,
                    title=item["title"][:255],
                    owner=(item.get("owner") or "")[:120],
                    deadline=parsed_deadline,
                    status=Task.STATUS_TODO,
                    is_ai_generated=True,
                )
            )
        if created:
            return Task.objects.bulk_create(created)
        return []

    def list_tasks(self, meeting_id: int):
        meeting = get_object_or_404(Meeting, pk=meeting_id)
        return meeting.tasks.all().order_by("created_at", "id")

    def create_task(self, meeting_id: int, data: dict) -> Task:
        meeting = get_object_or_404(Meeting, pk=meeting_id)
        deadline_raw = data.get("deadline")
        deadline = parse_date(deadline_raw) if isinstance(deadline_raw, str) and deadline_raw.strip() else None
        status = data.get("status") or Task.STATUS_TODO
        if status not in (Task.STATUS_TODO, Task.STATUS_IN_PROGRESS, Task.STATUS_COMPLETED):
            status = Task.STATUS_TODO
        return Task.objects.create(
            meeting=meeting,
            title=(data.get("title") or "").strip() or "Untitled Task",
            owner=(data.get("owner") or "").strip()[:120],
            deadline=deadline,
            status=status,
            is_ai_generated=False,
        )

    def update_task(self, task_id: int, data: dict) -> Task:
        task = get_object_or_404(Task, pk=task_id)
        if "title" in data:
            title = (data["title"] or "").strip()
            if title:
                task.title = title[:255]
        if "owner" in data:
            task.owner = (data["owner"] or "").strip()[:120]
        if "deadline" in data:
            deadline_raw = data["deadline"]
            if deadline_raw in (None, ""):
                task.deadline = None
            elif isinstance(deadline_raw, str):
                task.deadline = parse_date(deadline_raw.strip())
            else:
                task.deadline = deadline_raw
        if "status" in data:
            status = data["status"]
            if status in (Task.STATUS_TODO, Task.STATUS_IN_PROGRESS, Task.STATUS_COMPLETED):
                task.status = status
        task.save()
        return task

    def delete_task(self, task_id: int) -> None:
        task = get_object_or_404(Task, pk=task_id)
        task.delete()


class OperationsManager:
    """Orchestrates S3 file storage, Deepgram transcription, Groq extraction, and task progress."""

    def __init__(self, db: DBManager):
        self.db = db

    def get_recording_url(self, file_key: str) -> str:
        return s3_handler.fetch_file(file_key)

    def upload_audio(self, meeting_id: int, uploaded_file) -> AudioRecording:
        meeting = self.db.get_meeting(meeting_id)
        key = s3_handler.store_file(uploaded_file, meeting.id)
        return self.db.create_recording(meeting, key)

    def delete_recording(self, recording_id: int) -> None:
        recording = self.db.get_recording(recording_id)
        s3_handler.delete_file(recording.file_key)
        self.db.delete_recording(recording.id)

    def delete_meeting(self, meeting_id: int) -> None:
        meeting = self.db.get_meeting(meeting_id)
        for rec in meeting.recordings.all():
            s3_handler.delete_file(rec.file_key)
        self.db.delete_meeting(meeting.id)

    def transcribe_meeting_audio(self, meeting_id: int) -> tuple[int, list[Transcript]]:
        meeting = self.db.get_meeting(meeting_id)
        if not meeting.recordings.exists():
            raise ValueError("No audio recordings found for this meeting.")

        untranscribed = list(self.db.get_untranscribed_recordings(meeting))
        created_count = 0
        for recording in untranscribed:
            audio_bytes, content_type = s3_handler.get_file_bytes(recording.file_key)
            text = (ai.transcribe(audio_bytes, content_type) or "").strip()
            if not text:
                text = "(No speech detected)"
            self.db.create_transcript(meeting, recording, text)
            created_count += 1

        updated_transcripts = list(meeting.transcripts.all().order_by("created_at"))
        return created_count, updated_transcripts

    def generate_notes_and_tasks(self, meeting_id: int) -> tuple[MeetingNotes, list[Task]]:
        meeting = self.db.get_meeting(meeting_id)

        parts = []
        if meeting.raw_text and meeting.raw_text.strip():
            parts.append(f"Meeting Notes:\n{meeting.raw_text.strip()}")

        transcript_texts = [t.text.strip() for t in meeting.transcripts.all() if t.text and t.text.strip()]
        if transcript_texts:
            joined_transcripts = "\n\n".join(transcript_texts)
            parts.append(f"Audio Transcripts:\n{joined_transcripts}")

        combined_content = "\n\n".join(parts).strip()
        if not combined_content:
            raise ValueError("Please add meeting notes or generate a transcript first.")

        extracted = ai.extract_meeting_notes(
            content=combined_content,
            today_date=date.today().isoformat(),
        )

        with transaction.atomic():
            notes = self.db.upsert_notes(
                meeting=meeting,
                summary=extracted["summary"],
                key_decisions=extracted["key_decisions"],
                open_questions=extracted["open_questions"],
            )
            tasks = self.db.replace_ai_tasks(meeting=meeting, tasks_data=extracted["tasks"])

        return notes, tasks


class MeetingManager:
    """Single facade layer called by all DRF views."""

    def __init__(self):
        self.db = DBManager()
        self.ops = OperationsManager(self.db)

    def list_meetings(self, query: str = ""):
        return self.db.list_meetings(query=query)

    def get_meeting(self, meeting_id: int) -> Meeting:
        return self.db.get_meeting(meeting_id)

    def create_meeting(self, title: str, raw_text: str = "") -> Meeting:
        return self.db.create_meeting(title=title, raw_text=raw_text)

    def update_meeting(self, meeting_id: int, data: dict) -> Meeting:
        return self.db.update_meeting(meeting_id, data)

    def delete_meeting(self, meeting_id: int) -> None:
        return self.ops.delete_meeting(meeting_id)

    def upload_audio(self, meeting_id: int, uploaded_file) -> AudioRecording:
        return self.ops.upload_audio(meeting_id, uploaded_file)

    def delete_recording(self, recording_id: int) -> None:
        return self.ops.delete_recording(recording_id)

    def get_recording_url(self, file_key: str) -> str:
        return self.ops.get_recording_url(file_key)

    def transcribe_meeting(self, meeting_id: int) -> tuple[int, list[Transcript]]:
        return self.ops.transcribe_meeting_audio(meeting_id)

    def generate_notes(self, meeting_id: int) -> tuple[MeetingNotes, list[Task]]:
        return self.ops.generate_notes_and_tasks(meeting_id)

    def list_tasks(self, meeting_id: int):
        return self.db.list_tasks(meeting_id)

    def create_task(self, meeting_id: int, data: dict) -> Task:
        return self.db.create_task(meeting_id, data)

    def update_task(self, task_id: int, data: dict) -> Task:
        return self.db.update_task(task_id, data)

    def delete_task(self, task_id: int) -> None:
        return self.db.delete_task(task_id)


manager = MeetingManager()
