from rest_framework import serializers

from meetings.models import AudioRecording, Meeting, MeetingNotes, Task, Transcript
from services.manager import manager


class AudioRecordingSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()

    class Meta:
        model = AudioRecording
        fields = ["id", "meeting", "file_key", "url", "created_at"]

    def get_url(self, obj):
        return manager.get_recording_url(obj.file_key, request=self.context.get("request"))


class TranscriptSerializer(serializers.ModelSerializer):
    class Meta:
        model = Transcript
        fields = ["id", "meeting", "recording", "text", "created_at"]


class MeetingNotesSerializer(serializers.ModelSerializer):
    class Meta:
        model = MeetingNotes
        fields = ["id", "meeting", "summary", "key_decisions", "open_questions", "created_at"]


class TaskSerializer(serializers.ModelSerializer):
    class Meta:
        model = Task
        fields = [
            "id",
            "meeting",
            "title",
            "owner",
            "deadline",
            "status",
            "is_ai_generated",
            "created_at",
            "updated_at",
        ]


class MeetingListSerializer(serializers.ModelSerializer):
    task_count = serializers.IntegerField(read_only=True, default=0)
    completed_task_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Meeting
        fields = ["id", "title", "raw_text", "created_at", "task_count", "completed_task_count"]


class MeetingDetailSerializer(serializers.ModelSerializer):
    recordings = AudioRecordingSerializer(many=True, read_only=True)
    transcripts = TranscriptSerializer(many=True, read_only=True)
    notes = serializers.SerializerMethodField()
    tasks = TaskSerializer(many=True, read_only=True)

    class Meta:
        model = Meeting
        fields = [
            "id",
            "title",
            "raw_text",
            "created_at",
            "recordings",
            "transcripts",
            "notes",
            "tasks",
        ]

    def get_notes(self, obj):
        try:
            notes = obj.notes
        except MeetingNotes.DoesNotExist:
            return None
        return MeetingNotesSerializer(notes).data
