from django.urls import path

from meetings import views

urlpatterns = [
    path("health/", views.health_view, name="health"),
    path("meetings/", views.meeting_list_create_view, name="meeting-list-create"),
    path("meetings/<int:meeting_id>/", views.meeting_detail_view, name="meeting-detail"),
    path("meetings/<int:meeting_id>/audio/", views.meeting_audio_upload_view, name="meeting-audio-upload"),
    path("recordings/<int:recording_id>/", views.recording_detail_view, name="recording-detail"),
    path("meetings/<int:meeting_id>/transcribe/", views.meeting_transcribe_view, name="meeting-transcribe"),
    path("meetings/<int:meeting_id>/generate-notes/", views.meeting_generate_notes_view, name="meeting-generate-notes"),
    path("meetings/<int:meeting_id>/tasks/", views.meeting_tasks_view, name="meeting-tasks"),
    path("tasks/<int:task_id>/", views.task_detail_view, name="task-detail"),
]
