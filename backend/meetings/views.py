from rest_framework import status
from rest_framework.decorators import api_view, parser_classes
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response

from meetings.serializers import (
    AudioRecordingSerializer,
    MeetingDetailSerializer,
    MeetingListSerializer,
    MeetingNotesSerializer,
    TaskSerializer,
    TranscriptSerializer,
)
from services.manager import manager


@api_view(["GET"])
def health_view(request):
    return Response({"status": "ok"})


@api_view(["GET", "POST"])
def meeting_list_create_view(request):
    if request.method == "GET":
        query = request.query_params.get("q", "")
        meetings = manager.list_meetings(query=query)
        serializer = MeetingListSerializer(meetings, many=True)
        return Response(serializer.data)

    title = request.data.get("title", "")
    raw_text = request.data.get("raw_text", "")
    meeting = manager.create_meeting(title=title, raw_text=raw_text)
    serializer = MeetingDetailSerializer(meeting)
    return Response(serializer.data, status=status.HTTP_201_CREATED)


@api_view(["GET", "PATCH", "DELETE"])
def meeting_detail_view(request, meeting_id: int):
    if request.method == "GET":
        meeting = manager.get_meeting(meeting_id)
        serializer = MeetingDetailSerializer(meeting)
        return Response(serializer.data)

    if request.method == "PATCH":
        meeting = manager.update_meeting(meeting_id, request.data)
        serializer = MeetingDetailSerializer(meeting)
        return Response(serializer.data)

    manager.delete_meeting(meeting_id)
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(["POST"])
@parser_classes([MultiPartParser, FormParser])
def meeting_audio_upload_view(request, meeting_id: int):
    uploaded_file = request.FILES.get("file") or request.FILES.get("audio")
    if not uploaded_file:
        return Response(
            {"detail": "No audio file provided."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    recording = manager.upload_audio(meeting_id, uploaded_file)
    serializer = AudioRecordingSerializer(recording)
    return Response(serializer.data, status=status.HTTP_201_CREATED)


@api_view(["DELETE"])
def recording_detail_view(request, recording_id: int):
    manager.delete_recording(recording_id)
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(["POST"])
def meeting_transcribe_view(request, meeting_id: int):
    try:
        created_count, transcripts = manager.transcribe_meeting(meeting_id)
    except ValueError as exc:
        return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
    except Exception as exc:
        return Response({"detail": f"Transcription failed: {exc}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    serializer = TranscriptSerializer(transcripts, many=True)
    return Response({"created": created_count, "transcripts": serializer.data})


@api_view(["POST"])
def meeting_generate_notes_view(request, meeting_id: int):
    try:
        notes, tasks = manager.generate_notes(meeting_id)
    except ValueError as exc:
        return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
    except Exception as exc:
        return Response({"detail": f"Note generation failed: {exc}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    meeting = manager.get_meeting(meeting_id)
    return Response(
        {
            "notes": MeetingNotesSerializer(notes).data,
            "tasks": TaskSerializer(meeting.tasks.all(), many=True).data,
        }
    )


@api_view(["GET", "POST"])
def meeting_tasks_view(request, meeting_id: int):
    if request.method == "GET":
        tasks = manager.list_tasks(meeting_id)
        return Response(TaskSerializer(tasks, many=True).data)

    task = manager.create_task(meeting_id, request.data)
    return Response(TaskSerializer(task).data, status=status.HTTP_201_CREATED)


@api_view(["PATCH", "DELETE"])
@parser_classes([JSONParser])
def task_detail_view(request, task_id: int):
    if request.method == "PATCH":
        task = manager.update_task(task_id, request.data)
        return Response(TaskSerializer(task).data)

    manager.delete_task(task_id)
    return Response(status=status.HTTP_204_NO_CONTENT)
