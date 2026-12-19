import React, { useCallback, useEffect, useState } from "react";
import {
  checkHealth,
  createMeeting,
  createTask,
  deleteMeeting,
  deleteRecording,
  deleteTask,
  generateMeetingNotes,
  getMeeting,
  listMeetings,
  transcribeMeetingAudio,
  updateMeeting,
  updateTask,
  uploadMeetingAudio,
} from "./api";
import Sidebar from "./components/Sidebar";
import TopBar from "./components/TopBar";
import MeetingNotesInput from "./components/MeetingNotesInput";
import MeetingAudio from "./components/MeetingAudio";
import AudioTranscription from "./components/AudioTranscription";
import MeetingTranscripts from "./components/MeetingTranscripts";
import GenerateNotesBar from "./components/GenerateNotesBar";
import MeetingNotes from "./components/MeetingNotes";
import ActionItemsBoard from "./components/ActionItemsBoard";
import Toast from "./components/Toast";

export default function App() {
  const [isConnected, setIsConnected] = useState(true);
  const [meetings, setMeetings] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMeetingId, setSelectedMeetingId] = useState(null);

  const [title, setTitle] = useState("");
  const [rawText, setRawText] = useState("");
  const [recordings, setRecordings] = useState([]);
  const [transcripts, setTranscripts] = useState([]);
  const [notes, setNotes] = useState(null);
  const [tasks, setTasks] = useState([]);

  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAudio, setIsUploadingAudio] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isGeneratingNotes, setIsGeneratingNotes] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const applyMeetingDetail = useCallback((detail) => {
    setSelectedMeetingId(detail.id);
    setTitle(detail.title || "");
    setRawText(detail.raw_text || "");
    setRecordings(detail.recordings || []);
    setTranscripts(detail.transcripts || []);
    setNotes(detail.notes || null);
    setTasks(detail.tasks || []);
  }, []);

  const resetToNewMeeting = useCallback(() => {
    setSelectedMeetingId(null);
    setTitle("");
    setRawText("");
    setRecordings([]);
    setTranscripts([]);
    setNotes(null);
    setTasks([]);
  }, []);

  const fetchMeetingsList = useCallback(async (query = "") => {
    const data = await listMeetings(query);
    setMeetings(data);
    return data;
  }, []);

  const verifyHealthAndLoad = useCallback(async () => {
    try {
      await checkHealth();
      setIsConnected(true);
      await fetchMeetingsList(searchQuery);
    } catch {
      setIsConnected(false);
    }
  }, [fetchMeetingsList, searchQuery]);

  useEffect(() => {
    verifyHealthAndLoad();
  }, [verifyHealthAndLoad]);

  async function handleSelectMeeting(meetingId) {
    try {
      const detail = await getMeeting(meetingId);
      applyMeetingDetail(detail);
    } catch (err) {
      showToast(err.response?.data?.detail || "Failed to load meeting.", "error");
    }
  }

  async function ensureMeetingExists() {
    if (selectedMeetingId) return selectedMeetingId;
    const created = await createMeeting({
      title: title.trim() || "Untitled Meeting",
      raw_text: rawText,
    });
    applyMeetingDetail(created);
    await fetchMeetingsList(searchQuery);
    return created.id;
  }

  async function handleSaveMeeting() {
    setIsSaving(true);
    try {
      if (selectedMeetingId) {
        const updated = await updateMeeting(selectedMeetingId, {
          title: title.trim() || "Untitled Meeting",
          raw_text: rawText,
        });
        applyMeetingDetail(updated);
        showToast("Meeting notes saved.");
      } else {
        const created = await createMeeting({
          title: title.trim() || "Untitled Meeting",
          raw_text: rawText,
        });
        applyMeetingDetail(created);
        showToast("Meeting created.");
      }
      await fetchMeetingsList(searchQuery);
    } catch (err) {
      showToast(err.response?.data?.detail || "Failed to save meeting.", "error");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDeleteMeeting(meetingId) {
    try {
      await deleteMeeting(meetingId);
      if (selectedMeetingId === meetingId) {
        resetToNewMeeting();
      }
      await fetchMeetingsList(searchQuery);
      showToast("Meeting deleted.");
    } catch (err) {
      showToast(err.response?.data?.detail || "Failed to delete meeting.", "error");
    }
  }

  async function handleUploadAudio(file) {
    setIsUploadingAudio(true);
    try {
      const meetingId = await ensureMeetingExists();
      const uploaded = await uploadMeetingAudio(meetingId, file);
      setRecordings((prev) => [...prev, uploaded]);
      showToast("Audio uploaded.");
    } catch (err) {
      showToast(err.response?.data?.detail || "Audio upload failed.", "error");
    } finally {
      setIsUploadingAudio(false);
    }
  }

  async function handleDeleteRecording(recordingId) {
    try {
      await deleteRecording(recordingId);
      setRecordings((prev) => prev.filter((rec) => rec.id !== recordingId));
      setTranscripts((prev) => prev.filter((t) => t.recording !== recordingId));
      showToast("Recording deleted.");
    } catch (err) {
      showToast(err.response?.data?.detail || "Failed to delete recording.", "error");
    }
  }

  async function handleTranscribe() {
    if (!selectedMeetingId) return;
    setIsTranscribing(true);
    try {
      const res = await transcribeMeetingAudio(selectedMeetingId);
      setTranscripts(res.transcripts || []);
      if (res.created > 0) {
        showToast(`Generated ${res.created} transcript(s).`);
      } else {
        showToast("All recordings are already transcribed.");
      }
    } catch (err) {
      showToast(err.response?.data?.detail || "Transcription failed.", "error");
    } finally {
      setIsTranscribing(false);
    }
  }

  async function handleGenerateNotes() {
    setIsGeneratingNotes(true);
    try {
      let meetingId = selectedMeetingId;
      if (!meetingId) {
        meetingId = await ensureMeetingExists();
      } else {
        await updateMeeting(meetingId, {
          title: title.trim() || "Untitled Meeting",
          raw_text: rawText,
        });
      }

      const data = await generateMeetingNotes(meetingId);
      setNotes(data.notes);
      setTasks(data.tasks || []);
      await fetchMeetingsList(searchQuery);
      showToast("Meeting notes and tasks generated.");
    } catch (err) {
      showToast(err.response?.data?.detail || "Failed to generate notes.", "error");
    } finally {
      setIsGeneratingNotes(false);
    }
  }

  async function handleCreateTask(payload) {
    try {
      const meetingId = await ensureMeetingExists();
      const created = await createTask(meetingId, payload);
      setTasks((prev) => [...prev, created]);
      await fetchMeetingsList(searchQuery);
      showToast("Task added.");
    } catch (err) {
      showToast(err.response?.data?.detail || "Failed to create task.", "error");
    }
  }

  async function handleUpdateTask(taskId, updates) {
    const previousTasks = tasks;
    setTasks((prev) =>
      prev.map((task) => (task.id === taskId ? { ...task, ...updates } : task))
    );
    try {
      const saved = await updateTask(taskId, updates);
      setTasks((prev) => prev.map((task) => (task.id === taskId ? saved : task)));
      await fetchMeetingsList(searchQuery);
      showToast("Task updated.");
    } catch (err) {
      setTasks(previousTasks);
      showToast(err.response?.data?.detail || "Failed to update task.", "error");
    }
  }

  async function handleDeleteTask(taskId) {
    const previousTasks = tasks;
    setTasks((prev) => prev.filter((task) => task.id !== taskId));
    try {
      await deleteTask(taskId);
      await fetchMeetingsList(searchQuery);
      showToast("Task deleted.");
    } catch (err) {
      setTasks(previousTasks);
      showToast(err.response?.data?.detail || "Failed to delete task.", "error");
    }
  }

  const canGenerateNotes = Boolean(rawText.trim() || transcripts.length > 0);

  return (
    <div className="flex min-h-screen bg-[#F8F9FB] text-slate-900">
      <Sidebar
        meetings={meetings}
        selectedMeetingId={selectedMeetingId}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onNewMeeting={resetToNewMeeting}
        onSelectMeeting={handleSelectMeeting}
        onDeleteMeeting={handleDeleteMeeting}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          title={selectedMeetingId ? title : "New Meeting"}
          isConnected={isConnected}
          onRetryConnection={verifyHealthAndLoad}
        />

        <main className="mx-auto w-full max-w-5xl flex-1 space-y-5 px-6 py-6">
          <MeetingNotesInput
            title={title}
            rawText={rawText}
            onTitleChange={setTitle}
            onRawTextChange={setRawText}
            onSave={handleSaveMeeting}
            isSaving={isSaving}
          />

          <MeetingAudio
            recordings={recordings}
            onUploadAudio={handleUploadAudio}
            onDeleteRecording={handleDeleteRecording}
            isUploading={isUploadingAudio}
          />

          <AudioTranscription
            hasAudio={recordings.length > 0}
            isTranscribing={isTranscribing}
            onTranscribe={handleTranscribe}
          />

          <MeetingTranscripts transcripts={transcripts} />

          <GenerateNotesBar
            canGenerate={canGenerateNotes}
            isGenerating={isGeneratingNotes}
            onGenerate={handleGenerateNotes}
          />

          <MeetingNotes notes={notes} />

          <ActionItemsBoard
            tasks={tasks}
            canAddTask={Boolean(selectedMeetingId || title.trim() || rawText.trim())}
            onCreateTask={handleCreateTask}
            onUpdateTask={handleUpdateTask}
            onDeleteTask={handleDeleteTask}
          />
        </main>
      </div>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
