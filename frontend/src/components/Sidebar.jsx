import React from "react";
import { Sparkles, Plus, Search, FileText, Trash2 } from "lucide-react";

export default function Sidebar({
  meetings,
  selectedMeetingId,
  searchQuery,
  onSearchChange,
  onNewMeeting,
  onSelectMeeting,
  onDeleteMeeting,
}) {
  return (
    <aside className="flex h-screen w-72 shrink-0 flex-col border-r border-slate-200 bg-white">
      <div className="border-b border-slate-100 px-5 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-950 text-white shadow-sm">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h1 className="text-sm font-semibold tracking-tight text-slate-900">MeetNote AI</h1>
            <p className="text-xs text-slate-500">Meeting Assistant</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onNewMeeting}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>New Meeting</span>
        </button>

        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search history…"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        <div className="mb-2 flex items-center justify-between px-2">
          <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            MEETING HISTORY
          </span>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
            {meetings.length}
          </span>
        </div>

        {meetings.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center">
            <FileText className="mx-auto mb-2 h-5 w-5 text-slate-300" />
            <p className="text-xs font-medium text-slate-400">No meetings yet</p>
          </div>
        ) : (
          <ul className="space-y-1">
            {meetings.map((meeting) => {
              const isSelected = meeting.id === selectedMeetingId;
              return (
                <li key={meeting.id}>
                  <div
                    className={`group flex items-center justify-between rounded-xl px-3 py-2.5 text-left transition cursor-pointer ${
                      isSelected
                        ? "bg-slate-900 text-white"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                    onClick={() => onSelectMeeting(meeting.id)}
                  >
                    <div className="min-w-0 flex-1 pr-2">
                      <p className="truncate text-xs font-semibold">{meeting.title}</p>
                      <p
                        className={`mt-0.5 text-[11px] ${
                          isSelected ? "text-slate-300" : "text-slate-400"
                        }`}
                      >
                        {new Date(meeting.created_at).toLocaleDateString()} · {meeting.task_count ?? 0} tasks
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteMeeting(meeting.id);
                      }}
                      title="Delete meeting"
                      className={`rounded-lg p-1 opacity-0 transition group-hover:opacity-100 ${
                        isSelected
                          ? "text-slate-300 hover:bg-slate-800 hover:text-white"
                          : "text-slate-400 hover:bg-slate-200 hover:text-red-600"
                      }`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          <span>MeetNote AI</span>
        </div>
        <span className="font-mono text-[11px] text-slate-400">v1.0.0</span>
      </div>
    </aside>
  );
}
