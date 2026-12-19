from django.contrib import admin

from .models import AudioRecording, Meeting, MeetingNotes, Task, Transcript

admin.site.register(Meeting)
admin.site.register(AudioRecording)
admin.site.register(Transcript)
admin.site.register(MeetingNotes)
admin.site.register(Task)
